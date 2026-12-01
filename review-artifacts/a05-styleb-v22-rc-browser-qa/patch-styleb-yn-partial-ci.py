# Only patch a disposable D270 copy, never original release.
from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
def replace(old,new):
    global s
    assert s.count(old)==1,old
    s=s.replace(old,new)
replace('guard(offered&&offered.questions.length>0&&offset+offered.questions.length<=ex.length,\n   "Only complete D255-offered Y/N batches may be saved");\n  for(let j=0;j<offered.questions.length;j++){',
'''guard(offered&&offered.questions.length>0,"Only D255-offered Y/N may be saved");
  const take=Math.min(offered.questions.length,ex.length-offset);
  let stopped=false;
  for(let j=0;j<take;j++){''')
replace('Object.hasOwn(fromCode,e.responseCode)&&',
        '(Object.hasOwn(fromCode,e.responseCode)||e.responseCode==="NOT_ANSWERED")&&')
replace('ynState.responses[e.questionId]=fromCode[e.responseCode];',
'''if(e.responseCode==="NOT_ANSWERED"){
    guard(offset+j===ex.length-1,"Displayed unanswered probe must be last");
    stopped=true;
   }else{
    ynState.responses[e.questionId]=fromCode[e.responseCode];
   }''')
replace('offset+=offered.questions.length;',
'''offset+=take;
  if(stopped)guard(offset===ex.length,"No later exposures after stop");''')
# latest.next remains available for unfinished pair; no inference from unanswered.
p.write_text(s)
