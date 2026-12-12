import {defaultAdjustment,isIndex} from './lib/securities';
import {parseMinuteWindow} from './market-history';
import { DatabaseSync } from 'node:sqlite';
import { closeSync, openSync, realpathSync, unlinkSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { randomUUID,createHash } from 'node:crypto';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import {
  MAX_DAILY_BARS,
  marketSnapshotId,
  parseMarketSnapshotV1,
  parseStockContext,
  type StockContextResponse,
  type Adjustment,
  type MarketBar,
  type MarketField,
} from '@wanalysis/contracts';

const applicationId = 0x57414e41;
const fields: MarketField[] = ['open', 'high', 'low', 'close', 'volume', 'amount', 'turnoverRate'];
export const cnSymbol = /^(sh|sz|bj)\d{6}$/;
export const hkSymbol = /^hk(?:0\d{4}|[A-Z][A-Z0-9]{0,15})$/;
export const supportsChart = (symbol:string,adjust:string) =>
  isIndex(symbol) ? adjust==='' : cnSymbol.test(symbol) ? ['qfq','hfq',''].includes(adjust) : hkSymbol.test(symbol) && ['qfq',''].includes(adjust);
export type Location = { id: string; path: string };
type StoredBar = MarketBar & { id: number };
type Header = { name: string; fetched: string; members: Uint8Array };

type DailyWindow = { symbol: string; name: string; adjust: Adjustment; fetchedAt: string; asOf: string; bars: MarketBar[] };

function snapshotIds(members: Uint8Array): number[] {
  const manifest: number[] | { deltas: number[] } = JSON.parse(
    inflateRawSync(members, { maxOutputLength: 1024 * 1024 }).toString(),
  );
  if (Array.isArray(manifest)) return manifest;
  // Restore IDs in place so a small watchlist window needs no second full array.
  const ids = manifest.deltas;
  for (let i = 1; i < ids.length; i++) ids[i] = ids[i]! + ids[i - 1]!;
  return ids;
}

export class MarketDatabase {
  private readonly db: DatabaseSync;
  readonly location: Location;

  constructor(file: string) {
    const path = realpathSync(file);
    const uri = pathToFileURL(path);
    uri.searchParams.set('mode', 'rw');
    this.db = new DatabaseSync(uri.href);
    try {
      this.db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=3000');
      if (this.db.prepare('PRAGMA application_id').get()?.application_id !== applicationId ||
          this.db.prepare('PRAGMA user_version').get()?.user_version !== 3)
        throw Error('请选择现有的 Wanalysis v3 行情库');
      const id = this.db.prepare('SELECT id FROM identity').get()?.id;
      if (typeof id !== 'string') throw Error('数据库标识无效');
      this.db.prepare('SELECT b.turnoverRate, s.members FROM bars b, snapshots s LIMIT 0').all();

      this.location = { id, path: realpathSync(file) };
    } catch (error) {
      this.db.close();

      throw error;
    }
  }

  private completeDigest(symbol:string, adjust:Adjustment) {
    if(!this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='wtt_daily_history'").get())return '';
    return String(this.db.prepare('SELECT digest FROM wtt_daily_history WHERE symbol=? AND adj=?').get(symbol,adjust)?.digest??'');
  }

  lastDate(symbol:string,adjust:Adjustment){
    const day=this.db.prepare('SELECT max(last_date) AS day FROM snapshots WHERE symbol=? AND adj=?').get(symbol,adjust)?.day;
    return typeof day==='string' ? day : this.read(symbol,adjust,1)?.asOf;
  }

  save(input: unknown, full=false, from?:string) {
    const s = parseMarketSnapshotV1(input);
    if (
      s.period !== 'daily' ||
      !supportsChart(s.symbol,s.adjust) ||
      s.market !== s.symbol.slice(0, 2) ||
      !fields.every((field) => s.fields.includes(field))
    )
      throw Error('仅支持完整的 A 股日线或港股前复权日线快照');
    return this.persist(s,full,from);
  }

  private persist(s: DailyWindow,full:boolean,from?:string) {
    const fetched = new Date(s.fetchedAt).toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const complete=this.completeDigest(s.symbol,s.adjust);
      const header=this.latestHeader(s.symbol,s.adjust,complete);
      const pinned=new Map<MarketBar,number>();
      const priorIds=header ? snapshotIds(header.members) : [];
      const priorFirst=header && this.db.prepare('SELECT date FROM bars WHERE id=?').get(priorIds[0])?.date;
      if(from || full || complete || (typeof priorFirst==='string' && priorFirst<s.bars[0].date)){
        const prior=this.read(s.symbol,s.adjust,MAX_DAILY_BARS);
        if(prior){
          if(prior.asOf>s.asOf)throw Error('历史源落后于本机行情');
          if(from){
            const anchor=prior.bars.find(b=>b.date===from), first=s.bars[0];
            if(!anchor || first.date!==from)throw Error('增量行情缺少衔接交易日');
            if(s.adjust && Math.abs(first.open!-anchor.open!)>(s.symbol.startsWith('hk')?0.0005:0.011))
              throw Error('复权价格无法衔接，已保留原行情');
          }
          const incoming=new Map(s.bars.map(b=>[b.date,b]));
          const missing=prior.bars.filter((b,index)=>{
            if(incoming.has(b.date))return false;
            pinned.set(b,priorIds[index]);
            return true;
          });
          if(missing.length){
            const overlap=prior.bars.filter(b=>incoming.has(b.date));
            if(!overlap.length || overlap.some(b=>b.date!==prior.asOf &&
              Math.abs(incoming.get(b.date)!.close!-b.close!)>(s.symbol.startsWith('hk')?0.0005:0.011)))
              throw Error('历史价格口径发生变化，需要重新获取完整日线');
            s={...s,bars:[...missing,...s.bars].sort((a,b)=>a.date<b.date?-1:1)};
          }
          for(const b of prior.bars){
            const next=incoming.get(b.date);
            if(next && next.close===b.close && next.volume===b.volume){
              next.amount??=b.amount;
              next.turnoverRate??=b.turnoverRate;
            }
          }
        }
      }
      const digest = createHash('sha256').update(JSON.stringify(s.bars)).digest('hex');
      if(full || complete){
        if(!complete)this.db.exec('CREATE TABLE IF NOT EXISTS wtt_daily_history(symbol TEXT,adj TEXT,digest TEXT NOT NULL,PRIMARY KEY(symbol,adj)) WITHOUT ROWID');
        this.db.prepare('INSERT INTO wtt_daily_history VALUES(?,?,?) ON CONFLICT(symbol,adj) DO UPDATE SET digest=excluded.digest').run(s.symbol,s.adjust,digest);
      }
      const update = this.db.prepare(
        'UPDATE snapshots SET fetched=max(fetched,?), name=CASE WHEN fetched<=? THEN ? ELSE name END WHERE symbol=? AND adj=? AND digest=?',
      );
      if (!update.run(fetched, fetched, s.name, s.symbol, s.adjust, digest).changes) {
        const previous = this.db.prepare(
          'SELECT * FROM bars WHERE symbol=? AND adj=? AND date=? ORDER BY id DESC LIMIT 1',
        );
        const insert = this.db.prepare(
          'INSERT INTO bars(symbol,adj,date,open,high,low,close,volume,amount,turnoverRate) VALUES(?,?,?,?,?,?,?,?,?,?)',
        );
        // A snapshot pins immutable row IDs. A price correction appends only changed bars.
        const existing = this.db.prepare('SELECT 1 FROM bars WHERE symbol=? AND adj=? LIMIT 1').get(s.symbol, s.adjust);
        const ids = s.bars.map((b) => {
          const pinnedId=pinned.get(b);
          if(pinnedId!==undefined)return pinnedId;
          const old = existing && previous.get(s.symbol, s.adjust, b.date);
          if (old && fields.every((f) => old[f] === b[f])) return Number(old.id);
          return Number(insert.run(s.symbol, s.adjust, b.date, ...fields.map((f) => b[f])).lastInsertRowid);
        });
        // Consecutive trading days typically reference adjacent row IDs. Deltas keep
        // a daily archive of overlapping 2,000-bar windows small.
        const deltas = ids.map((id, index) => id - (ids[index - 1] ?? 0));
        const members = deflateRawSync(JSON.stringify({ deltas }));
        this.db
          .prepare('INSERT INTO snapshots(symbol,adj,digest,name,fetched,members,last_date) VALUES(?,?,?,?,?,?,?)')
          .run(s.symbol, s.adjust, digest, s.name, fetched, members, s.asOf);
      }
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
    return { count: s.bars.length, asOf: s.asOf };
  }

  private latestHeader(symbol:string,adjust:Adjustment,complete=this.completeDigest(symbol,adjust)){
    return this.db
      .prepare('SELECT name,fetched,members FROM snapshots WHERE symbol=? AND adj=? ORDER BY last_date DESC,fetched DESC,(digest=?) DESC LIMIT 1')
      .get(symbol, adjust, complete) as Header | undefined;
  }

  read(symbol: string, adjust: Adjustment, limit: number) {
    const header=this.latestHeader(symbol,adjust);
    if (!header) return undefined;
    const selected = snapshotIds(header.members).slice(-limit);
    const rows = this.db
      .prepare('SELECT b.* FROM json_each(?) AS j JOIN bars b ON b.id=j.value ORDER BY CAST(j.key AS INTEGER)')
      .all(JSON.stringify(selected)) as unknown as StoredBar[];
    if (!rows.length || rows.length !== selected.length) throw Error('快照记录不完整');
    const bars = rows.map(({ date, open, high, low, close, volume, amount, turnoverRate }) => ({
      date,
      open,
      high,
      low,
      close,
      volume,
      amount,
      turnoverRate,
    }));
    const base = {
      schemaVersion: 1,
      dataSemanticVersion: 'market-bars-v1',
      period: 'daily',
      basePeriod: 'daily',
      symbol,
      code: symbol.slice(2),
      market: symbol.slice(0, 2),
      name: header.name,
      fields,
      adjust,
      bars,
      quality: { status: 'valid', missingFields: fields.filter((f) => bars.some((b) => b[f] === null)) },
      fetchedAt: header.fetched,
      asOf: bars.at(-1)!.date,
    } as const;
    return { ...base, snapshotId: marketSnapshotId(base) };
  }

  readHourly(symbol:string,adjust:Adjustment) {
    if(!this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='hourly_snapshots'").get())return null;
    const row=this.db.prepare('SELECT payload FROM hourly_snapshots WHERE symbol=? AND adj=?').get(symbol,adjust);
    if(!row)return null;
    const data=parseMarketSnapshotV1(JSON.parse(String(row.payload)));
    if(data.period!=='hourly' || data.symbol!==symbol || data.adjust!==adjust)throw Error('本机 60 分钟行情与所选证券或复权方式不符');
    return data;
  }

  saveHourly(input:unknown,requestedAt:number) {
    const data=parseMarketSnapshotV1(input);
    if(data.period!=='hourly' || !supportsChart(data.symbol,data.adjust))throw Error('60 分钟行情身份无效');
    this.db.exec('CREATE TABLE IF NOT EXISTS hourly_snapshots(symbol TEXT,adj TEXT,asof TEXT,requested INTEGER,payload TEXT,PRIMARY KEY(symbol,adj)) WITHOUT ROWID');
    this.db.prepare(`INSERT INTO hourly_snapshots VALUES(?,?,?,?,?) ON CONFLICT(symbol,adj) DO UPDATE SET
      asof=excluded.asof,requested=excluded.requested,payload=excluded.payload
      WHERE (excluded.asof,excluded.requested)>=(hourly_snapshots.asof,hourly_snapshots.requested)`)
      .run(data.symbol,data.adjust,data.asOf,requestedAt,JSON.stringify(data));
    return this.readHourly(data.symbol,data.adjust);
  }

  readMinutes(symbol:string,adjust:Adjustment,minutes:5|15) {
    if(!this.db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='minute_snapshots'").get())return null;
    const row=this.db.prepare('SELECT payload FROM minute_snapshots WHERE symbol=? AND adj=? AND minutes=?').get(symbol,adjust,minutes);
    if(!row)return null;
    const data=parseMinuteWindow(JSON.parse(String(row.payload)));
    if(data.symbol!==symbol || data.adjust!==adjust || data.minutes!==minutes || !supportsChart(symbol,adjust))
      throw Error('本机分钟行情与所选证券、复权方式或周期不符');
    return data;
  }

  saveMinutes(input:unknown,requestedAt:number) {
    const data=parseMinuteWindow(input);
    if(!supportsChart(data.symbol,data.adjust))throw Error('分钟行情身份无效');
    this.db.exec(`CREATE TABLE IF NOT EXISTS minute_snapshots(
      symbol TEXT,adj TEXT,minutes INTEGER,asof TEXT,requested INTEGER,payload TEXT,
      PRIMARY KEY(symbol,adj,minutes)) WITHOUT ROWID`);
    this.db.prepare(`INSERT INTO minute_snapshots VALUES(?,?,?,?,?,?) ON CONFLICT(symbol,adj,minutes) DO UPDATE SET
      asof=excluded.asof,requested=excluded.requested,payload=excluded.payload
      WHERE (excluded.asof,excluded.requested)>=(minute_snapshots.asof,minute_snapshots.requested)`)
      .run(data.symbol,data.adjust,data.minutes,data.asOf,requestedAt,JSON.stringify(data));
    return this.readMinutes(data.symbol,data.adjust,data.minutes);
  }

  saveContext(context: StockContextResponse) {
    const value = parseStockContext(context, context.symbol);
    if (value.status === 'unavailable') return false;
    if (
      value.finance.status === 'unavailable' &&
      ['valid', 'partial'].includes(this.readContext(value.symbol)?.finance.status ?? '')
    )
      return false;
    const result = this.db
      .prepare(
        'INSERT INTO contexts(symbol,fetched,json) VALUES(?,?,?) ON CONFLICT(symbol) DO UPDATE SET fetched=excluded.fetched,json=excluded.json WHERE excluded.fetched>=contexts.fetched',
      )
      .run(value.symbol, new Date(value.fetchedAt).toISOString(), JSON.stringify(value));
    return Number(result.changes) > 0;
  }

  readContext(symbol: string) {
    const row = this.db.prepare('SELECT json FROM contexts WHERE symbol=?').get(symbol);
    return typeof row?.json === 'string' ? parseStockContext(JSON.parse(row.json), symbol) : undefined;
  }

  freshForViewing(symbol:string,adjust:Adjustment,now=new Date()){
    const snapshot=this.read(symbol,adjust,1);
    if(!snapshot)return false;
    const fetched=Date.parse(snapshot.fetchedAt), time=now.getTime();
    if(!Number.isFinite(fetched) || fetched>time)return false;
    const day=new Date(time+8*3600000).toISOString().slice(0,10);
    const close=Date.parse(day+(hkSymbol.test(symbol)?'T08:15:00Z':'T07:05:00Z'));
    if(time>=close){
      if(fetched<close)return false;
      if(snapshot.asOf===day && snapshot.quality.missingFields.length===0)return true;
    }
    return time-fetched<5*60000;
  }

  watchQuotes(symbols:string[]){
    // Drive the lookup by at most 20 row IDs, not the entire symbol/date index.
    const recent = this.db.prepare(`
      SELECT b.date,b.close,b.volume,b.amount FROM json_each(?) AS j
      CROSS JOIN bars b ON b.id=j.value WHERE b.symbol=? AND b.adj=?
      ORDER BY CAST(j.key AS INTEGER)`);
    return symbols.flatMap(symbol=>{
      let mode=defaultAdjustment(symbol);
      let header=this.latestHeader(symbol,mode);
      if(!header && hkSymbol.test(symbol) && !isIndex(symbol)){
        mode=mode ? '' : 'qfq';
        header=this.latestHeader(symbol,mode);
      }
      if(!header)return [];
      // Use the pinned order, including any historical corrections. Quotes don't need a chart snapshot ID.
      const ids=snapshotIds(header.members).slice(-20);
      const bars=recent.all(JSON.stringify(ids),symbol,mode) as unknown as Pick<MarketBar,'date'|'close'|'volume'|'amount'>[];
      if(!bars.length || bars.length!==ids.length)throw Error('快照记录不完整');
      const last=bars.at(-1)!,previous=bars.at(-2)?.close;
      const change=last.close!=null && previous!=null ? last.close-previous : null;
      return [{symbol,code:symbol.slice(2),name:header.name,price:last.close,change,
        changePercent:change!=null && previous ? change/previous*100 : null,
        amount:last.amount,volume:last.volume,asOf:last.date,recentCloses:bars.map(b=>b.close)}];
    });
  }

  reusableForBatch(now = new Date()) {
    // Shanghai has a fixed UTC+8 offset. Never skip intraday bars or infer a holiday.
    const day = new Date(now.getTime() + 8 * 3600000).toISOString().slice(0, 10);
    const cutoff = day + 'T07:05:00.000Z';
    const prices = new Set<string>();
    const complete = new Set<string>();
    if (now.toISOString() < cutoff) return {day, prices, complete};
    const midnight = new Date(day + 'T00:00:00+08:00').toISOString();
    const rows = this.db.prepare(`
      SELECT s.symbol, s.members,
        (c.fetched>=? AND CASE WHEN json_valid(c.json) THEN json_extract(c.json,'$.finance.status') END IN ('valid','partial')) AS has_finance
      FROM snapshots s LEFT JOIN contexts c ON c.symbol=s.symbol
      WHERE s.symbol NOT GLOB 'hk*' AND s.adj='qfq' AND s.last_date=? AND s.fetched>=?
      ORDER BY s.symbol, s.fetched DESC
    `).all(midnight, day, cutoff);
    const completeBar = this.db.prepare(`
      SELECT 1 FROM bars WHERE id=? AND symbol=? AND adj='qfq' AND date=?
        AND volume IS NOT NULL AND amount IS NOT NULL AND turnoverRate IS NOT NULL
    `);
    let previousSymbol = '';
    for (const row of rows) {
      const symbol = String(row.symbol);
      if (symbol === previousSymbol) continue;
      previousSymbol = symbol;
      const lastId = snapshotIds(row.members as Uint8Array).at(-1);
      if (lastId && completeBar.get(lastId, symbol, day)) {
        prices.add(symbol);
        if (row.has_finance) complete.add(symbol);
      }
    }
    return {day, prices, complete};
  }

  coverage(hk=false) {
    return this.db.prepare("SELECT max(last_date) AS asOf,count(DISTINCT symbol) AS symbols FROM snapshots WHERE (symbol GLOB 'hk*')=?").get(Number(hk));
  }

  stocks(query: string,hk=false) {
    return this.db
      .prepare(
        'SELECT symbol,name,substr(symbol,3) AS code,substr(symbol,1,2) AS market FROM snapshots WHERE (substr(symbol,1,2)=\'hk\')=? AND (instr(lower(symbol),?) OR instr(name,?)) GROUP BY symbol ORDER BY symbol LIMIT 30',
      )
      .all(Number(hk),query,query);
  }
  close() {
    this.db.close();
  }
}

// O_EXCL ensures even a racing create can never overwrite an existing file.
export function createDatabase(file:string){
  closeSync(openSync(file,'wx',0o600));
  let db:DatabaseSync|undefined;
  try {
    db=new DatabaseSync(file);
    db.exec(`BEGIN;
          PRAGMA application_id=${applicationId}; PRAGMA user_version=3;
          CREATE TABLE identity (id TEXT PRIMARY KEY);
          CREATE TABLE contexts (symbol TEXT PRIMARY KEY, fetched TEXT NOT NULL, json TEXT NOT NULL) WITHOUT ROWID;
          CREATE TABLE bars (id INTEGER PRIMARY KEY, symbol TEXT NOT NULL, adj TEXT NOT NULL, date TEXT NOT NULL,
            open REAL, high REAL, low REAL, close REAL, volume REAL, amount REAL, turnoverRate REAL);
          CREATE INDEX bar_date ON bars(symbol,adj,date);
          CREATE TABLE snapshots (symbol TEXT NOT NULL, adj TEXT NOT NULL, digest TEXT NOT NULL, name TEXT NOT NULL,
            fetched TEXT NOT NULL, members BLOB NOT NULL,last_date TEXT, PRIMARY KEY(symbol,adj,digest)) WITHOUT ROWID;
          CREATE INDEX newest ON snapshots(symbol,adj,last_date DESC,fetched DESC);
      CREATE TABLE history_imports(symbol TEXT NOT NULL,cutoff TEXT NOT NULL,source TEXT NOT NULL,listed TEXT NOT NULL,delisted TEXT,first_date TEXT NOT NULL,last_date TEXT NOT NULL,n INTEGER NOT NULL,digest TEXT NOT NULL,PRIMARY KEY(symbol,cutoff)) WITHOUT ROWID;`);
    db.prepare('INSERT INTO identity VALUES (?)').run(randomUUID());
    db.exec('COMMIT');
  }catch(e){db?.close();db=undefined;unlinkSync(file);throw e}finally{db?.close()}
}
