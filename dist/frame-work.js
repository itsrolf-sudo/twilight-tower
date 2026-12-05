// Cooperatively advance geometry construction without finishing a whole chunk in one frame.
export function advanceFrameWork(iterator,budgetMs=1,maxSteps=64,now=()=>performance.now()){
 const deadline=now()+budgetMs;let result={done:false};
 for(let n=0;n<maxSteps;n++){result=iterator.next();if(result.done||now()>=deadline)break;}
 return result;
}
