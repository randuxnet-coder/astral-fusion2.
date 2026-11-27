import {schedule} from '../SCENE-CLOCK01/schedule.mjs';
import {ownership} from '../SCENE-CLOCK01/ownership.mjs';
import {instanceTransform} from './transform.mjs';
export function placedFrame(instances,time){
 const frames=schedule(instances,time);
 const rights=ownership(instances,time);
 return {frames:frames.map(f=>({...f,transform:instanceTransform(instances.find(i=>i.id===f.id).transform)})),...rights};
}
