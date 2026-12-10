import { initInspector } from 'redlines'

initInspector()

const dlg = document.getElementById('dlg') as HTMLDialogElement
document.getElementById('open')!.addEventListener('click', () => dlg.showModal())
