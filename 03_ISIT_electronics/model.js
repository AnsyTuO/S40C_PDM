function createModel(){return {state:'IDLE',battery:80,cliff:false,bumper:false,lidar:true,bin:true,dock:false,jam:false,water:0,power:65,hour:12,night:false,log:[],tick:0,recover:0,fault:'',mission:false,avoid:0};}
function note(m,s){m.log.push(`${m.tick}: ${s}`);if(m.log.length>100)m.log.shift();}
function step(m,cmd='TICK'){
 m.tick++;let old=m.state;
 if(cmd==='STOP'){m.mission=false;m.state='IDLE';}
 else if(cmd==='START'){if(!['FAULT','CHARGING'].includes(m.state)){m.mission=true;m.state='CLEAN';}}
 else if(cmd==='PAUSE'&&m.state==='CLEAN'){m.state='PAUSE';}
 else if(cmd==='DOCK'&&m.state!=='FAULT'){m.mission=false;m.state='RETURN';}
 else if(cmd==='RESET'&&m.state==='FAULT'&&!m.cliff&&m.lidar&&!m.jam&&m.bin&&m.battery>5){m.state='IDLE';m.fault='';m.recover=0;m.mission=false;}
 if(m.dock){m.state='CHARGING';m.mission=false;m.fault='';}
 else if(m.cliff||m.jam||!m.bin||m.battery<=5){m.state='FAULT';m.mission=false;m.fault=m.cliff?'Перепад высоты':m.jam?'Заклинивание щётки':!m.bin?'Нет контейнера':'Критический заряд';}
 else if(!m.lidar&&['CLEAN','RETURN','AVOID','RECOVER'].includes(m.state)){m.state='RECOVER';m.recover++;if(m.recover>=3){m.state='FAULT';m.fault='Нет ответа LDS';m.mission=false;}}
 else if(m.state==='RECOVER'&&m.lidar){m.state='PAUSE';m.recover=0;}
 else if(m.state==='CHARGING'&&!m.dock){m.state='IDLE';}
 else if(m.battery<=15&&['CLEAN','AVOID','PAUSE'].includes(m.state)){m.state='RETURN';m.mission=false;}
 else if(m.bumper&&['CLEAN','RETURN','AVOID'].includes(m.state)){if(m.state!=='AVOID'){m.avoid=0;m.resume=old==='RETURN'||m.state==='RETURN'?'RETURN':'CLEAN';}m.state='AVOID';m.avoid++;if(m.avoid>=3){m.state='FAULT';m.fault='Препятствие не устранено';m.mission=false;}}
 else if(m.state==='AVOID'&&!m.bumper){m.state=m.resume||'CLEAN';m.avoid=0;}
 if(old!==m.state)note(m,old+' → '+m.state+(m.fault&&m.state==='FAULT'?' ('+m.fault+')':''));
 return outputs(m);
}
function outputs(m){let clean=m.state==='CLEAN', ret=m.state==='RETURN', avoid=m.state==='AVOID';let moving=clean||ret;return {left:moving?65:0,right:moving?65:avoid?35:0,brush:clean?70:0,fan:clean?m.power:0,pump:clean?m.water:0,brightness:m.night&&(m.hour>=23||m.hour<7)?10:100,alert:m.state==='FAULT'?'Авария: '+m.fault:m.state==='RECOVER'?'Повторная инициализация LDS':m.state==='RETURN'?'Возврат на базу':'Норма'};}

if(typeof module!=="undefined")module.exports={createModel,step,outputs};