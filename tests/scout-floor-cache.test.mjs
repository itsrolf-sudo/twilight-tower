import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {localPath} from '../dist/scout-navigation.js';
let calls=0,checks=0;const seen=new Set();
const surfaces={floor(x,z){calls++;const key=x+','+z;assert(!seen.has(key),'same floor must not be queried twice in one route search');seen.add(key);return 10;},blocked(a,b){checks++;return b.x>4&&b.x<6&&Math.abs(b.z)<8;}};
const path=localPath(new T.Vector3(0,10,0),new T.Vector3(12,10,0),surfaces);assert(path);console.log({floorQueries:calls,collisionChecks:checks});
const before=calls;seen.clear();localPath(new T.Vector3(0,10,0),new T.Vector3(12,10,0),surfaces);assert(calls>before,'new search must recheck world changes');
