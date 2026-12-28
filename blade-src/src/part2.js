/* ============ 第二部（第6~10章）数据挂载点 ============ */
if(typeof CHAPTERS2!=='undefined'){CHAPTERS.push(...CHAPTERS2)}
if(typeof STORY2!=='undefined'){Object.assign(STORY,STORY2)}
if(typeof MOVES2!=='undefined'){Object.assign(MOVES,MOVES2)}
if(typeof BOSSES2!=='undefined'){Object.assign(BOSSES,BOSSES2)}
if(typeof MN2!=='undefined'){Object.assign(MN,MN2)}
if(typeof VARS2!=='undefined'){Object.assign(VARS,VARS2)}
if(typeof CAST2!=='undefined'){Object.assign(CAST,CAST2)}
if(typeof FINALE2!=='undefined'&&typeof FINALE!=='undefined'){Object.assign(FINALE,FINALE2);for(const k in FINALE2){MOVES[k+'_fin']=FINALE2[k].s;if(MN[k])MN[k][k+'_fin']=FINALE2[k].n}}
