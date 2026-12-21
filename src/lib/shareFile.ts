/** iOS: abre la hoja de compartir (Calendario, Guardar en Archivos…); si no hay, descarga el archivo. */
export async function shareFile(content: string, filename: string, type: string): Promise<void> {
  const file = new File([content], filename, { type })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }) } catch { /* el usuario canceló */ }
    return
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
