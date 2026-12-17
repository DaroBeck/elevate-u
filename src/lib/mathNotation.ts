/** A small, safe notation shared by lessons, practice PDFs and editable Word files.
 * Staff can write \frac{top}{bottom}. Existing recognisable maths ratios still work.
 * Do not guess that slash-separated words, URLs, dates or chained ratios are maths. */
export type MathPiece =
  | {kind:"text";text:string}
  | {kind:"fraction";numerator:string;denominator:string};

const fracCommand = /^\\(?:dfrac|tfrac|frac)\s*/;
const delimiters: Record<string,string> = {"(":")","[":"]","{":"}"};
const vulgar: Record<string,[string,string]> = {
  "½":["1","2"],"⅓":["1","3"],"⅔":["2","3"],"¼":["1","4"],"¾":["3","4"],
  "⅕":["1","5"],"⅖":["2","5"],"⅗":["3","5"],"⅘":["4","5"],"⅙":["1","6"],"⅚":["5","6"],
  "⅛":["1","8"],"⅜":["3","8"],"⅝":["5","8"],"⅞":["7","8"],
};
const functions="sin|cos|tan|log|ln|exp";
const symbols="[a-zA-Zα-ωΑ-ΩφπθλμΔ∞ẋẏ]";
const digit="(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const suffix="(?:[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻₀₁₂₃₄₅₆₇₈₉′']|\\^[+-]?\\d)*";
const atom=new RegExp(`^(?:[+−-]?\\s*)?(?:(?:${functions})\\s+${symbols}${suffix}|d[²³]?${symbols}${suffix}|(?:√)?(?:${digit}(?:\\s*${symbols})?|${symbols})${suffix})$`,"iu");
const wordChar=/[\p{L}\p{N}_]/u;

export function mathGroup(source:string,at:number):{value:string;end:number}|undefined {
  const close=delimiters[source[at]];
  if (!close) return;
  const stack=[close];
  for(let p=at+1;p<source.length;p++){
    const c=source[p];
    if(c==="\n")return;
    if(delimiters[c]) stack.push(delimiters[c]);
    else if(c===")"||c==="]"||c==="}"){
      if(stack.pop()!==c)return;
      if(!stack.length)return {value:source.slice(at+1,p),end:p+1};
    }
  }
}

function findOperand(source:string,slash:number,left:boolean):{at:number;end:number;value:string}|undefined {
  const direction=left?-1:1;
  let edge=slash+direction;
  while(source[edge]===" "||source[edge]==="\t")edge+=direction;
  if(!source[edge])return;
  if(left && /[)\]]/.test(source[edge])){
    for(let from=edge-1;from>=Math.max(0,edge-200);from--) {
      if(source[from]==="\n")break;
      if(source[from]!=="("&&source[from]!=="[")continue;
      const group=mathGroup(source,from);
      if(group?.end===edge+1 && /[\d\p{L}]/u.test(group.value) && !/[A-Za-z]{4,}\s+[A-Za-z]{3,}/.test(group.value)){
        // A closing parenthesis may be part of a function call such as log(x).
        // Explicit notation is required rather than dropping the function name.
        if(wordChar.test(source[from-1]??""))return;
        return {at:from,end:group.end,value:group.value};
      }
    }
    return;
  }
  if(!left && (source[edge]==="("||source[edge]==="[")){
    const group=mathGroup(source,edge);
    if(group && /[\d\p{L}]/u.test(group.value) && !/[A-Za-z]{4,}\s+[A-Za-z]{3,}/.test(group.value))return {at:edge,end:group.end,value:group.value};
    return;
  }
  for(let n=29;n>=1;n--){
    const at=left?edge-n+1:edge;
    const end=left?edge+1:edge+n;
    if(at<0||end>source.length)continue;
    let value=source.slice(at,end);
    if(value!==value.trim()||!atom.test(value))continue;
    if((left&&wordChar.test(source[at-1]??""))||(!left&&wordChar.test(source[end]??"")))continue;
    if((left&&source[at-1]==="."&&/\d/.test(source[at-2]??""))||(!left&&source[end]==="."&&/\d/.test(source[end+1]??"")))continue;
    // Keep leading signs whose meaning depends on the preceding expression.
    if(left&&/^[+−-]/.test(value)&&wordChar.test(source.slice(0,at).trimEnd().slice(-1))){
      value=value.slice(1).trimStart();
      return {at:end-value.length,end,value};
    }
    return {at,end,value};
  }
}

export function mathPieces(source:string,depth=0):MathPiece[] {
  if(depth>8||!source)return source?[{kind:"text",text:source}]:[];
  const result:MathPiece[]=[];
  let start=0;
  function append(at:number,end:number,numerator:string,denominator:string){
    if(at>start)result.push({kind:"text",text:source.slice(start,at)});
    result.push({kind:"fraction",numerator,denominator});
    start=end;
  }
  for(let i=0;i<source.length;i++){
    if(i<start)continue;
    const c=source[i];
    if(c==="\\"){
      if(source[i+1]==="("||source[i+1]===")"){
        if(i>start)result.push({kind:"text",text:source.slice(start,i)});
        start=i+2;
        continue;
      }
      const command=fracCommand.exec(source.slice(i));
      if(!command)continue;
      const first=i+command[0].length;
      if(source[first]!=="{")continue;
      const numerator=mathGroup(source,first);
      const second=numerator && numerator.end+(source.slice(numerator.end).match(/^\s*/)?.[0].length??0);
      if(!numerator||second===undefined||source[second]!=="{")continue;
      const denominator=mathGroup(source,second);
      if(!denominator||!numerator.value.trim()||!denominator.value.trim())continue;
      append(i,denominator.end,numerator.value.trim(),denominator.value.trim());
      i=denominator.end-1;
    } else if(c==="/"&&source[i-1]!=="/"&&source[i+1]!=="/"){
      const left=findOperand(source,i,true), right=findOperand(source,i,false);
      if(!left||!right||left.at<start)continue;
      if(/[/]/.test(source.slice(0,left.at).trimEnd().slice(-1))||/[/]/.test(source.slice(right.end).trimStart()[0]??""))continue;
      if(source.slice(0,left.at).match(/(?:https?:\/\/|www\.)[^\s]*$/i))continue;
      append(left.at,right.end,left.value,right.value);
      i=right.end-1;
    } else if(vulgar[c]) {
      append(i,i+1,...vulgar[c]);
    }
  }
  if(start<source.length)result.push({kind:"text",text:source.slice(start)});
  return result.length?result:[{kind:"text",text:source}];
}

const named: Record<string,string> = {
  alpha:"α",beta:"β",gamma:"γ",delta:"δ",Delta:"Δ",theta:"θ",lambda:"λ",mu:"μ",pi:"π",sigma:"σ",omega:"ω",
  times:"×",cdot:"·",div:"÷",pm:"±",le:"≤",leq:"≤",ge:"≥",geq:"≥",ne:"≠",neq:"≠",approx:"≈",
  infty:"∞",sin:"sin",cos:"cos",tan:"tan",log:"log",ln:"ln",exp:"exp",int:"∫",sum:"∑",sqrt:"√",
  left:"",right:"",
};

/** Replace known text commands only; no user HTML is interpreted. */
export function mathSymbols(source:string):string {
  return source.replace(/\\([A-Za-z]+)(?![A-Za-z])/g,(all,word:string)=>Object.hasOwn(named,word)?named[word]:all)
    .replace(/\\[,; ]/g,"\u2009");
}
