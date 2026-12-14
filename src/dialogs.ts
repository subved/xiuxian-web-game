// Some older mobile WebViews expose the dialog element without a modal API.
export function ensureDialogs(doc: Document): void {
  const stack: HTMLDialogElement[] = [];
  for (const dialog of doc.querySelectorAll('dialog')) {
    if (typeof dialog.showModal === 'function') continue;
    let previous: HTMLElement | null = null;
    dialog.classList.add('legacyModal');
    dialog.setAttribute('role','dialog');
    dialog.setAttribute('aria-modal','true');
    dialog.tabIndex = -1;
    Object.defineProperty(dialog,'open',{get:()=>dialog.hasAttribute('open')});
    dialog.showModal = () => {
      if (dialog.open) return;
      previous = doc.activeElement as HTMLElement;
      dialog.setAttribute('open','');
      dialog.style.zIndex = String(1000 + stack.push(dialog));
      dialog.focus();
    };
    dialog.close = () => {
      if (!dialog.open) return;
      dialog.removeAttribute('open');
      stack.splice(stack.indexOf(dialog),1);
      (stack[stack.length-1] || previous)?.focus();
      previous=null;
      dialog.dispatchEvent(new Event('close'));
    };
  }
  if (!doc.querySelector('.legacyModal')) return;
  for(const event of ['click','pointerdown','focusin','keydown']){
    doc.addEventListener(event, e=>{
      const top = stack[stack.length-1];
      if(!top) return;
      if(event==='keydown' && (e as KeyboardEvent).key==='Escape'){
        e.preventDefault(); e.stopImmediatePropagation();
        if(top.dispatchEvent(new Event('cancel',{cancelable:true}))) top.close();
      }else if(!top.contains(e.target as Node)){
        e.preventDefault(); e.stopImmediatePropagation();
        if(event==='focusin') top.focus();
      }
    },true);
  }
}
