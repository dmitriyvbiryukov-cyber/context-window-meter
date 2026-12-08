/* Local multilingual estimator. Not an exact model tokenizer. */
(function(root){
  const count = text => {
    if(typeof text !== 'string' || !text) return 0;
    let n=0;
    for(const part of text.match(/\p{Script=Cyrillic}+|\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}+|[\p{L}\p{M}]+|\p{N}+|\s+|[^\p{L}\p{M}\p{N}\s]/gu)||[]){
      const len=Array.from(part).length;
      n+= /^\s+$/u.test(part)?len/8:/^\p{Script=Cyrillic}/u.test(part)?Math.max(1,len/3):/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(part)?len:/^\p{N}/u.test(part)?Math.ceil(len/3):/^\p{L}/u.test(part)?Math.max(1,len/4):Math.max(1,new TextEncoder().encode(part).length/3);
    }
    return Math.ceil(n);
  };
  if(typeof module==='object' && module.exports) module.exports=count;
  else root.__cwmEstimate=count;
})(globalThis);
