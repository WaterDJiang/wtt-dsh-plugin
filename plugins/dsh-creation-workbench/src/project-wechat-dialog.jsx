import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import qrcode from 'qrcode-generator';
import { DialogBody, DialogFooter, DialogHeader, UiButton } from './ui/controls.jsx';
import { UserError } from './user-feedback.jsx';
import { projectAgentName, projectAgentWeChatTitle } from './project-agent-name.mjs';

const labels={unbound:'微信未连接',preparing:'正在获取二维码…',scan:'用微信扫一扫',scanned:'请在手机微信上确认',
  pin:'微信需要验证',connecting:'微信已绑定',online:'微信已连接',expired:'微信授权已过期',
  retrying:'正在重连微信…',elsewhere:'微信已在另一个 DSH 实例运行'};

function qrImage(text) {
  if(!text)return null;
  const code=qrcode(0,'M');
  code.addData(text);
  code.make();
  return code.createDataURL(4,16);
}

export function ProjectWeChatDialog({ projectId, canvasId, request, onClose }) {
  const titleId=useId(),dialog=useRef(null),busyRef=useRef(false),epoch=useRef(0);
  const folderId=useId(),pathId=useId();
  const openingCanvas=useRef(canvasId);
  const [state,setState]=useState(null),[parent,setParent]=useState('');
  const [restoring,setRestoring]=useState(null);
  const [readError,setReadError]=useState('');
  const [pin,setPin]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{
    dialog.current?.showModal();
    const controller=new AbortController();
    let reading=false;
    async function read(action,data={}){
      if(busyRef.current||reading)return;
      reading=true;
      const version=epoch.current;
      try{
        const result=await request('project-wechat-'+action,data,projectId,undefined,controller.signal);
        if(!controller.signal.aborted&&version===epoch.current){
          setReadError('');setState(result);setRestoring(value=>value===result.routeVersion?value:null);setParent(current=>current||result.parentProjectId||'');
        }
      }catch(cause){if(!controller.signal.aborted&&version===epoch.current)setReadError(cause.message);}
      finally{reading=false;}
    }
    void read('connect',{canvasId:openingCanvas.current});
    const timer=setInterval(()=>void read('status'),1300);
    return ()=>{epoch.current++;clearInterval(timer);controller.abort();};
  },[projectId,request]);

  const qr=useMemo(()=>{
    if(state?.phase!=='scan')return {};
    try{return {image:qrImage(state.qr)};}catch{return {error:'二维码内容无法显示，请重新获取'};}
  },[state?.phase,state?.qr]);

  async function change(action,data) {
    if(busyRef.current)return;
    busyRef.current=true;setBusy(true);setError('');setReadError('');
    const version=++epoch.current;
    try{
      const result=await request('project-wechat-'+action,data,projectId);
      if(version===epoch.current){setState(result);setParent(result.parentProjectId||'');}
    }catch(cause){if(version===epoch.current)setError(cause.message);}
    finally{
      if(version===epoch.current){setBusy(false);setPin('');}
      busyRef.current=false;
    }
  }

  const phase=state?.phase;
  const pairing=['preparing','scan','scanned','pin'].includes(phase);
  const selected=state?.projects.find(item=>item.id===parent);
  const canPair=phase==='unbound'||phase==='expired'||Boolean(qr.error)||(!state&&Boolean(error||readError));
  const canSave=state?.bound&&!pairing&&parent&&parent!==state.parentProjectId;
  const visibleError=error||readError||qr.error||state?.error;
  return <dialog ref={dialog} className="wtt-dialog wtt-wechat-dialog" aria-labelledby={titleId} onCancel={event=>{
    event.preventDefault();onClose();
  }}>
    <form onSubmit={event=>{event.preventDefault();if(phase==='pin'&&pin)void change('pin',{pairingId:state.pairingId,pin});}}>
      <DialogHeader title={projectAgentWeChatTitle} titleId={titleId} onClose={onClose}/>
      <DialogBody>
        <p className="wtt-wechat-status" data-phase={phase} role="status">
          {labels[phase]||(visibleError?'无法获取二维码':'正在获取二维码…')}
        </p>
        {qr.image&&<img className="wtt-wechat-qr" src={qr.image} alt="微信扫码绑定二维码"/>}
        {phase==='pin'&&<label className="wtt-field"><span>手机微信校验码</span>
          <input autoFocus type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={pin}
            onChange={event=>setPin(event.target.value.replace(/[^0-9]/g,''))} disabled={busy}/>
        </label>}
        {state?.bound&&!pairing&&state.routed&&<section className="wtt-wechat-target">
          <h3>当前接待</h3>
          <p>{state.receiverName}</p>
          <small>在 WTT Bot 的「管理 → 第三方连接」切换。</small>
        </section>}
        {state?.target&&(!state.routed||pairing)&&<section className="wtt-wechat-target">
          <h3>{pairing?'首次扫码的起始位置':'微信当前工作位置'}</h3>
          <dl><dt>项目</dt><dd>{state.target.projectName}</dd>
            <dt>画布</dt><dd>{state.target.canvasTitle||'暂无画布'}</dd></dl>
        </section>}
        {state?.targetError&&<UserError error={state.targetError}/>}
        {state?.bound&&!state.routed&&!pairing&&phase!=='expired'&&<p className="wtt-wechat-guide">
          在微信 ClawBot 私聊发送<strong>「菜单」</strong>，可切换项目、切换或新建画布。
        </p>}
        {visibleError&&<UserError error={visibleError}/>}
        {state?.bound&&!pairing&&<details className="wtt-wechat-settings">
          <summary>连接设置</summary>
          <div className="wtt-field">
            <label htmlFor={folderId}>微信新建项目的存放目录</label>
            <select id={folderId} aria-describedby={selected?pathId:undefined} value={parent} disabled={busy} onChange={event=>setParent(event.target.value)}>
              {state.projects.map(project=><option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
            {selected&&<small id={pathId} className="wtt-wechat-path">{selected.path}</small>}
          </div>
          {state.routed&&phase!=='expired'&&(restoring?<div>
            <p>改回后，后续微信消息将由工作台的{projectAgentName}接待。</p>
            <div className="wtt-wechat-actions">
              <UiButton disabled={busy} onClick={()=>setRestoring(null)}>取消</UiButton>
              <UiButton variant="primary" disabled={busy} onClick={()=>void change('restore-workbench',{routeVersion:restoring})}>确认切换</UiButton>
            </div>
          </div>:<UiButton disabled={busy} onClick={()=>setRestoring(state.routeVersion)}>改回{projectAgentName}</UiButton>)}
          <div className="wtt-wechat-actions">
            <UiButton disabled={busy} onClick={()=>void change('disconnect',{routeVersion:state.routeVersion})}>断开微信</UiButton>
            {canSave&&<UiButton variant="primary" disabled={busy} onClick={()=>void change('parent',{parentProjectId:parent,routeVersion:state.routeVersion})}>保存目录</UiButton>}
          </div>
        </details>}
      </DialogBody>
      {(canPair||phase==='pin')&&<DialogFooter>
        {canPair&&<UiButton variant="primary" disabled={busy} onClick={()=>void change('pair',{canvasId:openingCanvas.current,refresh:Boolean(qr.error)})}>{busy?'正在获取…':'获取二维码'}</UiButton>}
        {phase==='pin'&&<UiButton type="submit" variant="primary" disabled={busy||!pin}>提交校验码</UiButton>}
      </DialogFooter>}
    </form>
  </dialog>;
}
