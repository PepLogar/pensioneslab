// Saving a file the page makes (console exports, chart SVGs). Where the browser allows it (Chrome, Edge),
// the page opens its own «Guardar como» before making the file, because the browser only allows it right
// after the click; then «Guardado» is said only once the file is written. Elsewhere the file is handed to
// the browser, and the page says so: it cannot know whether the browser saved it (docs/DECISIONES.md).

export function handOver(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: filename, hidden: true });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/**
 * @param {{ name: string, mime: string, ext: string, make: () => Promise<Blob>|Blob, onSaved?: (name: string, verified?: boolean) => void }} file
 * @returns {Promise<string>} the sentence to show: saved, cancelled or handed to the browser
 */
export async function saveFile({ name, mime, ext, make, onSaved }) {
  let handle = null;
  if (typeof window.showSaveFilePicker === 'function') {
    try {
      handle = await window.showSaveFilePicker({ suggestedName: name, startIn: 'downloads', types: [{ description: ext.slice(1).toUpperCase(), accept: { [mime]: [ext] } }] });
    } catch (error) {
      if (error?.name === 'AbortError') return 'No se ha guardado: cancelado.';
      if(error?.name==='NotAllowedError'||error?.name==='SecurityError')throw Error('Permiso denegado para guardar. Revisa los permisos del navegador.');
      if(error?.name!=='NotSupportedError')throw Error('No se pudo abrir el selector de archivos. '+error.message);
    }
  }
  const blob = await make();
  if (handle) {
    let out,phase='abrir';
    try {
      out = await handle.createWritable();
      phase='escribir';
      await out.write(blob);
      phase='cerrar';
      await out.close();
    } catch (error) {
      try { await out?.abort?.(); } catch { /* The stream may already be closed. */ }
      const file=handle.name||name;
      const cause=error?.name==='NoModificationAllowedError'?'Archivo bloqueado.':
       error?.name==='NotAllowedError'||error?.name==='SecurityError'?'Permiso denegado.':
       error?.name==='QuotaExceededError'?'Espacio insuficiente.':
       error?.name==='AbortError'?'Escritura interrumpida.':'Comprueba si el archivo está abierto o protegido.';
      throw Error('No se pudo '+phase+' '+file+'. '+cause+' Revisa el destino y vuelve a guardar o elige otro nombre.');
    }
    if(onSaved&&ext==='.json'&&typeof handle.getFile==='function'){
      let actual;
      try{actual=await (await handle.getFile()).arrayBuffer();}
      catch{throw Error('Escritura terminada, pero no se pudo releer el archivo. Se mantiene la copia pendiente de verificar.');}
      const expected=new Uint8Array(await blob.arrayBuffer()),read=new Uint8Array(actual);
      if(expected.length!==read.length||!expected.every((byte,i)=>read[i]===byte))
       throw Error('El archivo releído no coincide. Conserva la consulta abierta y prueba otro destino.');
      onSaved(handle.name||name,true);
      return 'Guardado y verificado: '+(handle.name||name)+'.';
    }
    onSaved?.(handle.name||name);
    return `Guardado: ${handle.name}.`;
  }
  handOver(blob, name);
  return `Pasado al navegador: ${name}. Si no aparece, mira sus descargas (Ctrl+J).`;
}
