import {isIndex,isMainlandFund} from './lib/securities';
import {MAX_DAILY_BARS,marketSnapshotId, parseMarketBar, parseMarketSnapshotV1, type Adjustment, type MarketField, type MarketBar} from './contracts';

async function request(url: URL, signal?: AbortSignal, headers?: HeadersInit) {
  const timeout = AbortSignal.timeout(15000);
  const res = await fetch(url, {headers,redirect:'error',signal:signal ? AbortSignal.any([signal,timeout]) : timeout});
  if (!res.ok) throw Object.assign(Error('历史数据源 HTTP '+res.status),{status:res.status});
  return res;
}

async function json(url:URL,signal?:AbortSignal){
  return (await request(url,signal)).json();
}

export async function stockDirectory(signal?: AbortSignal) {
  const raw = await json(new URL('https://www.cninfo.com.cn/new/data/szse_stock.json'), signal);
  if (!Array.isArray(raw.stockList)) throw Error('未取得全市场证券目录');
  const stocks = new Map<string,string>();
  for (const row of raw.stockList) {
    if (row.category !== 'A股' || !/^\d{6}$/.test(row.code) || !row.zwjc) continue;
    const market = /^6/.test(row.code) ? 'sh' : /^[03]/.test(row.code) ? 'sz' : /^[489]/.test(row.code) ? 'bj' : '';
    if (market) stocks.set(market+row.code, row.zwjc);
  }
  if (!stocks.size) throw Error('全市场证券目录为空');
  return [...stocks].map(([symbol,name])=>({symbol,name}));
}

const fields: MarketField[] = ['open','high','low','close','volume','amount','turnoverRate'];
const numeric = (value: unknown) => value === '' || value == null || !Number.isFinite(Number(value)) ? null : Number(value);

type Prior = ReturnType<typeof parseMarketSnapshotV1> | undefined;

function finishHistory(symbol:string,adjust:string,name:string,bars:MarketBar[],prior:Prior){
  const old=new Map(prior?.bars.map(b=>[b.date,b]));
  if(bars.some(b=>[b.open,b.high,b.low,b.close].some(x=>x===null)))throw Error('历史日线价格不完整');
  if(prior && prior.asOf>bars.at(-1)!.date)throw Error('历史源落后于本机行情');
  if(prior && bars.length<2000 && prior.bars[0]!.date<bars[0]!.date){
    const overlap=bars.filter(b=>old.has(b.date));
    if(!overlap.length || overlap.some(b=>Math.abs(b.close!-old.get(b.date)!.close!)>(symbol.startsWith('hk')?0.0005:0.011)))throw Error('复权基准无法衔接，已保留原归档');
    bars=[...prior.bars.filter(b=>b.date<bars[0]!.date),...bars].slice(-2000);
  }
  const data={schemaVersion:1,dataSemanticVersion:'market-bars-v1',adjust,period:'daily',basePeriod:'daily',fields,symbol,market:symbol.slice(0,2),code:symbol.slice(2),name,asOf:bars.at(-1)!.date,fetchedAt:new Date().toISOString(),bars,quality:{status:'valid',missingFields:fields.filter(f=>bars.some(b=>b[f]===null))}} as const;
  return parseMarketSnapshotV1({...data,snapshotId:marketSnapshotId(data)});
}

// Tencent supplies the exchange separately from the display code.
export async function securitySuggestions(query:string,hk:boolean,signal?:AbortSignal){
  const terms=query.trim().toLowerCase().split(/\s+/);
  const key=terms[0].replace(/^(hk|sh|sz)(?=[a-z0-9])/,'');
  if(key.length<2)return [];
  const url=new URL('https://smartbox.gtimg.cn/s3/');
  url.search=new URLSearchParams({v:'2',t:hk?'hk':'all',q:key}).toString();
  const body=await (await request(url,signal)).text();
  const value=/^\s*v_hint="([^"]*)";?\s*$/.exec(body);
  if(!value)throw Error('证券目录格式无效');
  return value[1].split('^').flatMap(row=>{
    const [market,code,escaped,,type]=row.split('~'),symbol=market+code;
    if(!escaped)return [];
    if(hk){
      if(market!=='hk' || !(type==='ZS' && isIndex(symbol) || ['GP','ETF'].includes(type) && /^0\d{4}$/.test(code)))return [];
    }else if(!['sh','sz'].includes(market) || !/^\d{6}$/.test(code) ||
      !(type==='ZS' && isIndex(symbol) || type?.endsWith('ETF') && isMainlandFund(symbol) || type==='GP-A'))return [];
    const name=escaped.replace(/\\u([\da-f]{4})/gi,(_,n)=>String.fromCharCode(parseInt(n,16)));
    if(!terms.every(t=>(symbol+' '+name+' '+(type??'')).toLowerCase().includes(t)))return [];
    return [{market,code,symbol,name}];
  });
}
export const hkStocks=(query:string,signal?:AbortSignal)=>securitySuggestions(query,true,signal);

async function checkHkStock(symbol:string,signal?:AbortSignal){
  const [stocks,response]=await Promise.all([
    hkStocks(symbol,signal),
    request(new URL('https://qt.gtimg.cn/q=r_'+symbol),signal),
  ]);
  const quote=new TextDecoder('gb18030').decode(await response.arrayBuffer()).split('~');
  if(!stocks.some(stock=>stock.symbol===symbol) || quote[2]!==symbol.slice(2) || quote[75]!=='HKD')
    throw Error('未能确认该证券的港元交易柜台');
}

class HistorySourceUnavailable extends Error {}
class HistoryIdentityMismatch extends Error {}

async function eastmoneyBars(symbol:string,prior:Prior,signal?:AbortSignal,intraday?:{adjust:Adjustment;minutes:5|15|60},fullAdjust?:Adjustment,from?:string){
  const hk=symbol.startsWith('hk');
  const market=hk?(isIndex(symbol)?100:116):symbol.startsWith('sh')?1:0;
  const code=symbol.slice(2);
  const url=new URL('/api/qt/stock/kline/get',(hk || intraday || fullAdjust!==undefined)?'https://33.push2his.eastmoney.com':'https://push2his.eastmoney.com');
  url.search=new URLSearchParams({secid:market+'.'+code,klt:intraday?String(intraday.minutes):'101',fqt:intraday ? ({'':'0',qfq:'1',hfq:'2'} as const)[intraday.adjust] : '1',end:new Date(Date.now()+8*3600000).toISOString().slice(0,10).replaceAll('-',''),lmt:intraday?'600':hk || (prior?.bars.length??0)>640?'2000':'640',
    fields1:'f1,f2,f3,f4,f5,f6',fields2:'f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61'}).toString();
  if(fullAdjust!==undefined){
    url.searchParams.set('fqt',({'':'0',qfq:'1',hfq:'2'} as const)[fullAdjust]);
    url.searchParams.set('beg',from?.replaceAll('-','')??'19000101');
    url.searchParams.set('lmt',String(MAX_DAILY_BARS));
  }
  async function loadPage(){
    const {data}=await json(url,signal).catch(error=>{
      if(hk && !signal?.aborted && (!error.status || error.status>=500))
        throw new HistorySourceUnavailable(error.message);
      throw error;
    });
    if(data && (data.code!==code || data.market!==market))throw new HistoryIdentityMismatch('历史源未返回所选证券');
    if(!data || !data.name || !Array.isArray(data.klines) || !data.klines.length)
      throw Error('历史源未返回所选证券');
    return data as {name:string;klines:string[]};
  }
  const data=await loadPage();
  let lines=data.klines;
  if(fullAdjust!==undefined){
    // Verify the first trading day even if the server silently caps a date-range request.
    while(lines.length<MAX_DAILY_BARS && (!from || lines[0].split(',')[0]>from)){
      const [first, ,close]=lines[0].split(',');
      url.searchParams.set('end',first.replaceAll('-',''));
      const older=(await loadPage()).klines;
      const boundary=older.at(-1)!.split(',');
      if(boundary[0]!==first || numeric(boundary[2])!==numeric(close))throw Error('历史分页价格或日期不一致');
      if(older.length===1)break;
      if(older[0].split(',')[0]>=first)throw Error('历史分页未能向前推进');
      lines=older.slice(0,-1).concat(lines);
    }
  }
  const old=new Map(prior?.bars.map(b=>[b.date,b]));
  const bars=lines.map((line:string)=>{
    const [date,open,close,high,low,volume,amount,,,,turnoverRate]=line.split(',');
    return {date,open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),
      volume:numeric(volume),amount:numeric(amount)??(hk?null:old.get(date)?.amount??null),
      turnoverRate:numeric(turnoverRate)??(hk?null:old.get(date)?.turnoverRate??null)};
  });
  return {name:data.name,bars,end:url.searchParams.get('end')!,hk};
}

async function eastmoneyWindow(symbol:string,prior:Prior,signal?:AbortSignal,hourlyAdjust?:Adjustment,fullAdjust?:Adjustment,from?:string){
  const {name,bars,end,hk}=await eastmoneyBars(symbol,prior,signal,hourlyAdjust===undefined?undefined:{adjust:hourlyAdjust,minutes:60},fullAdjust,from);
  if(fullAdjust!==undefined){
    if(from && bars[0].date!==from)throw Error('行情源缺少衔接交易日');
    const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
    if(bars.length>=MAX_DAILY_BARS || bars.some(b=>b.date>today || (hk && (b.low===null || b.low<=0))))throw Error('完整日线范围无效');
    if(hk && isIndex(symbol))for(const b of bars)b.volume=null;
    return finishHistory(symbol,fullAdjust,name,bars,undefined);
  }
  if(hourlyAdjust!==undefined){
    return finishHourly(symbol,hourlyAdjust,name,bars,'东方财富');
  }
  if(hk && bars.some(b=>b.date.replaceAll('-','')>end || b.low===null || b.low<=0))
    throw Error('港股历史日期或复权价格无效，已保留原归档');
  return finishHistory(symbol,'qfq',name,bars,prior);
}

async function tencentPagedWindow(symbol:string,prior:Prior,signal?:AbortSignal,adjust='qfq',full=false,from?:string){
  const hk=symbol.startsWith('hk');
  const url=new URL('https://web.ifzq.gtimg.cn/appstock/app/'+(hk && adjust ? 'hkfqkline' : 'newfqkline')+'/get');
  const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  let end=today, name='';
  let bars:MarketBar[]=[];
  while(full || bars.length<2000){
    // An explicit end date omits the in-progress session on the newest page.
    const count=from ? Math.max(1,Math.min(640,1+(Date.parse(end)-Date.parse(from))/86400000)) : 640;
    url.searchParams.set('param',[symbol,'day',from??'',bars.length ? end : '',String(count),adjust].join(','));
    const stock=(await json(url,signal)).data?.[symbol];
    const quote=stock?.qt?.[symbol], rows=stock?.[adjust+'day'];
    if(quote?.[2]!==symbol.slice(2) || (hk && !isIndex(symbol) && quote[75]!=='HKD') || !quote[1] || !Array.isArray(rows) || !rows.length || rows.length>(bars.length ? 640 : 641))
      throw Error('腾讯未返回所选证券及价格口径的日线');
    name=quote[1];
    const page:MarketBar[]=rows.map(([date,open,close,high,low,volume])=>({
      date,open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),volume:hk && isIndex(symbol)?null:numeric(volume),
      amount:null,turnoverRate:null,
    }));
    if(page.some((b,i)=>!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || b.date>end || (i>0 && b.date<=page[i-1].date) || b.low===null || (hk && b.low<=0)))
      throw Error('腾讯历史日期或复权价格无效');
    if(bars.length){
      const overlap=page.pop()!;
      if(overlap.date!==end || overlap.close!==bars[0].close)throw Error('历史分页价格或日期不一致');
    }
    bars=page.concat(bars);
    if(from && bars[0].date<=from){
      bars=bars.filter(b=>b.date>=from);
      if(bars[0]?.date!==from)throw Error('行情源缺少衔接交易日');
      break;
    }
    if(!page.length && from)throw Error('行情源未覆盖衔接交易日');
    if(!page.length || (!full && rows.length<640))break;
    if(bars.length>=MAX_DAILY_BARS)throw Error('完整日线超出可验证的历史范围');
    end=bars[0].date;
  }
  const previous=new Map(prior?.bars.map(b=>[b.date,b]));
  for(const bar of bars){
    const old=previous.get(bar.date);
    if(old && old.volume===bar.volume && old.close===bar.close){
      bar.amount=old.amount;bar.turnoverRate=old.turnoverRate;
    }
  }
  return finishHistory(symbol,adjust,name,full?bars:bars.slice(-2000),prior);
}

async function tencentWindow(symbol:string, adjust:string, prior:ReturnType<typeof parseMarketSnapshotV1>|undefined, signal?:AbortSignal) {
  async function history(endpoint:string){
    const url=new URL('https://web.ifzq.gtimg.cn/appstock/app/'+endpoint+'/get');
    url.searchParams.set('param',[symbol,'day','','','640',adjust].join(','));
    const stock=(await json(url,signal)).data?.[symbol];
    const quote=stock?.qt?.[symbol],rows=stock?.[adjust+'day'];
    if(!Array.isArray(rows)||!rows.length||quote?.[2]!==symbol.slice(2))throw Error('历史源未返回该股票日线');
    return {quote,rows};
  }
  const {quote,rows}=await history('newfqkline').catch(error=>{
    if(signal?.aborted||error.status===429)throw error;
    return history('fqkline');
  });
  if(isIndex(symbol) || isMainlandFund(symbol)){
    const bars=rows.map(([date,open,close,high,low,volume])=>({
      date,open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),
      volume:numeric(volume),amount:null,turnoverRate:null,
    }));
    return finishHistory(symbol,adjust,quote[1],bars,prior);
  }
  const aux = new URL('https://q.stock.sohu.com/hisHq');
  aux.search = new URLSearchParams({code:'cn_'+symbol.slice(2),start:String(rows[0][0]).replaceAll('-',''),end:String(rows.at(-1)[0]).replaceAll('-',''),stat:'0',order:'A',period:'d',rt:'json'}).toString();
  const supplemental = await json(aux,signal).catch(error=>{
    if(signal?.aborted || error.status===429)throw error;
    return [];
  });
  const byDate = new Map<string,unknown[]>();
  if (supplemental[0]?.code==='cn_'+symbol.slice(2)) for(const row of supplemental[0].hq??[]) byDate.set(row[0],row);
  const old = new Map(prior?.bars.map(b=>[b.date,b]));
  const bars:MarketBar[] = rows.map((row:unknown[])=>{
    const [date,open,close,high,low,volume]=row;
    const lots=numeric(volume), previous=old.get(String(date)), extra=byDate.get(String(date));
    const amount=numeric(extra?.[8]),turnover=numeric(String(extra?.[9]??'').replace('%',''));
    return {date:String(date),open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),volume:lots,amount:amount===null?previous?.amount??null:amount*10000,turnoverRate:turnover??previous?.turnoverRate??null};
  });
  return finishHistory(symbol,adjust,quote[1],bars,prior);
}

export async function dailyHistorySince(symbol:string,adjust:Adjustment,signal:AbortSignal,from?:string){
  if(symbol.startsWith('hk') && !isIndex(symbol))await checkHkStock(symbol,signal);
  try{return await eastmoneyWindow(symbol,undefined,signal,undefined,adjust,from)}
  catch(primary){
    if(signal.aborted || primary.status===429 || primary instanceof HistoryIdentityMismatch)throw primary;
    try{return await tencentPagedWindow(symbol,undefined,signal,adjust,true,from)}
    catch(backup){
      if(signal.aborted || backup.status===429)throw backup;
      throw Error((from?'增量行情获取失败：':'完整历史获取失败：')+primary.message+'；'+backup.message);
    }
  }
}

export async function historicalWindow(symbol:string,adjust:string,prior:Prior,signal?:AbortSignal){
  if(isIndex(symbol)){
    if(adjust!=='')throw Error('指数仅提供原始点位');
    return symbol.startsWith('hk') ? tencentPagedWindow(symbol,prior,signal,'') : tencentWindow(symbol,'',prior,signal);
  }
  if(symbol.startsWith('hk')){
    if(adjust==='' && /^hk0\d{4}$/.test(symbol)){
      await checkHkStock(symbol,signal);
      return tencentPagedWindow(symbol,prior,signal,'');
    }
    if(adjust!=='qfq' || !/^hk0\d{4}$/.test(symbol))throw Error('仅支持港元普通股前复权日线');
    await checkHkStock(symbol,signal);
    try {return await eastmoneyWindow(symbol,prior,signal)}
    catch(primary){
      if(!(primary instanceof HistorySourceUnavailable) || signal?.aborted)throw primary;
      try{return await tencentPagedWindow(symbol,prior,signal)}
      catch(backup){
        if(signal?.aborted || backup.status===429)throw backup;
        throw Error('东方财富：'+primary.message+'；腾讯港股日线：'+backup.message);
      }
    }
  }
  let errorMessage='';
  if(adjust==='qfq' && /^(sz|sh)/.test(symbol)){
    try {return await eastmoneyWindow(symbol,prior,signal)}
    catch(error){if(signal?.aborted || error.status===429)throw error;errorMessage=error.message}
  }
  try {return await tencentWindow(symbol,adjust,prior,signal)}
  catch(error){
    if(!errorMessage || signal?.aborted || error.status===429)throw error;
    throw Error('东方财富：'+errorMessage+'；腾讯历史：'+error.message);
  }
}

function finishHourly(symbol:string,adjust:Adjustment,name:string,bars:MarketBar[],hourlySource:'东方财富'|'同花顺'|'腾讯'){
  if(!bars.length || bars.some(b=>[b.open,b.high,b.low,b.close].some(v=>v===null || v<=0)))throw Error('60 分钟行情价格不完整');
  const snapshot={schemaVersion:1,dataSemanticVersion:'market-bars-v1',period:'hourly',basePeriod:'hourly',adjust,
    symbol,code:symbol.slice(2),market:symbol.slice(0,2),name,hourlySource,fields,bars,asOf:bars.at(-1)!.date,fetchedAt:new Date().toISOString(),
    quality:{status:'valid',missingFields:fields.filter(f=>bars.some(b=>b[f]===null))}} as const;
  return parseMarketSnapshotV1({...snapshot,snapshotId:marketSnapshotId(snapshot)});
}

function tonghuashunCode(symbol:string){
  const code=symbol.slice(2);
  if(symbol.startsWith('hk'))return 'hk_'+(isIndex(symbol)?code:'HK'+code.replace(/^0(\d{4})$/,'$1'));
  if(symbol==='sh000001')return 'hs_1A0001';
  if(symbol.startsWith('sh') && !isIndex(symbol))return '33_'+code;
  if(symbol.startsWith('sz'))return '17_'+code;
  return undefined;
}

function localTime(stamp:string,minutes:number){
  if(!/^\d{12}$/.test(stamp))throw Error(minutes+' 分钟时间戳无效');
  return stamp.slice(0,4)+'-'+stamp.slice(4,6)+'-'+stamp.slice(6,8)+' '+stamp.slice(8,10)+':'+stamp.slice(10);
}

async function tonghuashunBars(symbol:string,adjust:Adjustment,key:string,minutes:5|60,signal?:AbortSignal){
  const lineType=(minutes===60?'5':'3')+({'':'0',qfq:'1',hfq:'2'} as const)[adjust];
  const url=new URL('/v6/line/'+key+'/'+lineType+'/last.js','https://d.10jqka.com.cn');
  url.searchParams.set('_',new Date(Date.now()+8*3600000).toISOString().slice(0,10).replaceAll('-',''));
  const response=await request(url,signal,{Referer:'https://stockpage.10jqka.com.cn/'});
  const text=new TextDecoder('gb18030').decode(await response.arrayBuffer()).trim();
  const prefix='quotebridge_v6_line_'+key+'_'+lineType+'_last(';
  if(!text.startsWith(prefix) || !/\);?$/.test(text))throw Error('同花顺返回的证券或周期不符');
  const data=JSON.parse(text.slice(prefix.length,text.lastIndexOf(')')));
  if(!data.name || typeof data.data!=='string')throw Error('同花顺未返回分时行情');
  const hk=symbol.startsWith('hk');
  const bars=data.data.split(';').filter(Boolean).map((row:string)=>{
    const [stamp,open,high,low,close,shares,amount,turnover]=row.split(',');
    const date=localTime(stamp,minutes);
    const volume=numeric(shares);
    return {date,open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),
      volume:hk || volume===null?volume:volume/100,amount:numeric(amount),turnoverRate:numeric(turnover)};
  });
  return {name:String(data.name),bars:bars as MarketBar[]};
}

export async function hourlyWindow(symbol:string,adjust:Adjustment,signal?:AbortSignal,dailyAsOf?:string){
  if(symbol.startsWith('hk') && !isIndex(symbol))await checkHkStock(symbol,signal);
  let primary:ReturnType<typeof parseMarketSnapshotV1>|undefined;
  let firstError='东方财富暂未返回行情';
  try{
    primary=await eastmoneyWindow(symbol,undefined,signal,adjust);
    if(!dailyAsOf || primary.asOf.slice(0,10)>=dailyAsOf)return primary;
  }catch(error){
    if(signal?.aborted || error.status===429)throw error;
    firstError=error.message;
  }
  if(rawMainlandIndex(symbol,adjust)){
    try{
      const {name,bars}=await indexMinutes(symbol,60,signal);
      const backup=finishHourly(symbol,adjust,name,bars,'腾讯');
      if(!primary || backup.asOf>primary.asOf)primary=backup;
      if(!dailyAsOf || primary.asOf.slice(0,10)>=dailyAsOf)return primary;
    }catch(error){
      if(signal?.aborted || error.status===429)throw error;
      firstError+='；腾讯：'+error.message;
    }
  }
  const key=tonghuashunCode(symbol);
  if(key){
    try{
      const {name,bars}=await tonghuashunBars(symbol,adjust,key,60,signal);
      const backup=finishHourly(symbol,adjust,name,bars,'同花顺');
      return primary && primary.asOf>=backup.asOf?primary:backup;
    }catch(error){
      if(signal?.aborted || !primary)throw Error('东方财富：'+firstError+'；同花顺：'+error.message);
    }
  }
  if(primary)return primary;
  throw Error(firstError);
}

// RSI uses these windows only as evidence. Never pass them off as hourly snapshots.
export type MinuteWindow = {
  symbol:string;adjust:Adjustment;minutes:5|15;bars:MarketBar[];asOf:string;fetchedAt:string;
  source:'东方财富'|'同花顺'|'腾讯';
};

export function parseMinuteWindow(input:unknown):MinuteWindow {
  const data=input as MinuteWindow;
  if(!data || typeof data.symbol!=='string' || !['','qfq','hfq'].includes(data.adjust) ||
    ![5,15].includes(data.minutes) || !['东方财富','同花顺','腾讯'].includes(data.source) ||
    (data.source==='腾讯' && !rawMainlandIndex(data.symbol,data.adjust)) ||
    !Number.isFinite(Date.parse(data.fetchedAt)) || !Array.isArray(data.bars) || !data.bars.length || data.bars.length>2000)
    throw Error('分钟行情身份或窗口无效');
  const {symbol,adjust,minutes,asOf,fetchedAt,source}=data;
  const hk=symbol.startsWith('hk');
  const bars=data.bars.map((row,index)=>{
    const bar=parseMarketBar(row,'第 '+(index+1)+' 根 '+minutes+' 分钟线',true);
    const time=bar.date.slice(11);
    if((index && bar.date<=data.bars[index-1].date) || bar.low!<=0 ||
      Number(time.slice(3))%minutes!==0 ||
      !(time>'09:30' && time<=(hk?'12:00':'11:30') || time>'13:00' && time<=(hk?'16:00':'15:00')))
      throw Error(minutes+' 分钟行情价格、交易时段或时间轴无效');
    return bar;
  });
  if(asOf!==bars.at(-1)!.date || !(Date.parse(asOf.replace(' ','T')+':00+08:00')<=Date.parse(fetchedAt)))
    throw Error(minutes+' 分钟行情含未结束的时段或末根不一致');
  return {symbol,adjust,minutes,bars,asOf,fetchedAt,source};
}

function fifteenFromFive(bars:MarketBar[]):MarketBar[]{
  const result:MarketBar[]=[];
  const stamp=(bar:MarketBar)=>Date.parse(bar.date.replace(' ','T')+':00+08:00');
  for(let i=2;i<bars.length;i++){
    const c=bars[i],b=bars[i-1],a=bars[i-2];
    const end=Number(c.date.slice(-2));
    if(end%15)continue;
    // Exchange-local timestamps label the end. Exactly three successive bars are required.
    if(stamp(c)-stamp(b)!==300000 || stamp(b)-stamp(a)!==300000)continue;
    const sum=(f:'volume'|'amount'|'turnoverRate')=>[a,b,c].some(v=>v[f]===null)?null:a[f]!+b[f]!+c[f]!;
    result.push({date:c.date,open:a.open,close:c.close,high:Math.max(a.high!,b.high!,c.high!),low:Math.min(a.low!,b.low!,c.low!),
      volume:sum('volume'),amount:sum('amount'),turnoverRate:sum('turnoverRate')});
  }
  return result;
}

// This endpoint returns raw prices even when a qfq/hfq parameter is supplied.
function rawMainlandIndex(symbol:string,adjust:Adjustment){
  return adjust==='' && isIndex(symbol) && !symbol.startsWith('hk');
}

async function indexMinutes(symbol:string,minutes:5|15|60,signal?:AbortSignal){
  const period='m'+minutes;
  const url=new URL('https://ifzq.gtimg.cn/appstock/app/kline/mkline');
  url.searchParams.set('param',[symbol,period,'','640',''].join(','));
  const stock=(await json(url,signal)).data?.[symbol];
  const rows=stock?.[period],quote=stock?.qt?.[symbol];
  if(quote?.[2]!==symbol.slice(2) || !quote[1] || !Array.isArray(rows) || !rows.length || rows.length>640)
    throw Error('腾讯未返回所选指数的 '+minutes+' 分钟行情');
  const bars=rows.map(([stamp,open,close,high,low,volume])=>({
    date:localTime(stamp,minutes),open:numeric(open),high:numeric(high),low:numeric(low),close:numeric(close),
    volume:numeric(volume),amount:null,turnoverRate:null
  }));
  if(minutes===60 && bars.some(b=>!['10:30','11:30','14:00','15:00'].includes(b.date.slice(11))))
    throw Error('腾讯指数小时线时间无效');
  return {name:String(quote[1]),bars};
}

// The 5- and 15-minute requests from the same chart may race to the same fallback.
const pendingFive=new WeakMap<AbortSignal,{key:string;task:ReturnType<typeof tonghuashunBars>}>();
function fallbackFive(symbol:string,adjust:Adjustment,code:string,signal?:AbortSignal){
  if(!signal)return tonghuashunBars(symbol,adjust,code,5);
  const key=symbol+':'+adjust;
  const pending=pendingFive.get(signal);
  if(pending?.key===key)return pending.task;
  const task=tonghuashunBars(symbol,adjust,code,5,signal).finally(()=>{
    if(pendingFive.get(signal)?.task===task)pendingFive.delete(signal);
  });
  pendingFive.set(signal,{key,task});
  return task;
}

export async function minuteWindow(symbol:string,adjust:Adjustment,minutes:5|15,signal?:AbortSignal,dailyAsOf?:string):Promise<MinuteWindow>{
  if(minutes!==5 && minutes!==15)throw Error('分钟周期无效');
  if(symbol.startsWith('hk') && !isIndex(symbol))await checkHkStock(symbol,signal);
  function finish(rows:MarketBar[],source:MinuteWindow['source']):MinuteWindow{
    const now=Date.now();
    const cutoff=new Date(now+8*3600000).toISOString().slice(0,16).replace('T',' ');
    const closed=rows.filter(b=>b.date<=cutoff && !(symbol.startsWith('hk') && b.date.slice(11)>'16:00'));
    if(!closed.length)throw Error('暂无已结束的分钟行情');
    const five=source==='同花顺';
    const window=parseMinuteWindow({symbol,adjust,minutes:five?5:minutes,bars:closed,asOf:closed.at(-1)?.date,
      fetchedAt:new Date(now).toISOString(),source});
    if(!five || minutes===5)return window;
    const bars=fifteenFromFive(window.bars);
    if(!bars.length)throw Error('缺少完整的 15 分钟行情');
    return {...window,minutes,bars,asOf:bars.at(-1)!.date};
  }
  let primary:MinuteWindow|undefined;
  let firstError='东方财富暂未返回行情';
  try{
    const {bars}=await eastmoneyBars(symbol,undefined,signal,{adjust,minutes});
    primary=finish(bars,'东方财富');
    if(!dailyAsOf || primary.asOf.slice(0,10)>=dailyAsOf)return primary;
  }catch(error){
    if(signal?.aborted || error.status===429 || error instanceof HistoryIdentityMismatch)throw error;
    firstError=error.message;
  }
  if(rawMainlandIndex(symbol,adjust)){
    try{
      const {bars}=await indexMinutes(symbol,minutes,signal);
      const backup=finish(bars,'腾讯');
      if(!primary || backup.asOf>primary.asOf)primary=backup;
      if(!dailyAsOf || primary.asOf.slice(0,10)>=dailyAsOf)return primary;
    }catch(error){
      if(signal?.aborted || error.status===429)throw error;
      firstError+='；腾讯：'+error.message;
    }
  }
  const key=tonghuashunCode(symbol);
  if(key){
    try{
      const {bars}=await fallbackFive(symbol,adjust,key,signal);
      const backup=finish(bars,'同花顺');
      return primary && primary.asOf>=backup.asOf?primary:backup;
    }catch(error){
      if(signal?.aborted)throw error;
      if(!primary)throw Error('东方财富：'+firstError+'；同花顺：'+error.message);
    }
  }
  if(primary)return primary;
  throw Error(firstError);
}
