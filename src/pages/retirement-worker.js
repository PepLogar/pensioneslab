import {retirement} from '../domain/retirement-risk.js';
self.onmessage=async({data:{cases,params}})=>{
  try{
    const result=await retirement(cases,params,n=>{self.postMessage({n});return true;});
    self.postMessage({result});
  }catch(e){self.postMessage({error:e.message});}
};