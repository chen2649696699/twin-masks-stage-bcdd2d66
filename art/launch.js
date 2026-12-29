// A file:// navigation cannot import ES modules in ordinary browsers.
const bootMessage=document.getElementById('boot')
if (location.protocol==='file:') {
  bootMessage.textContent='请在题包根目录运行 node serve.mjs，再访问终端显示的网址。'
} else {
  window.addEventListener('error',()=>{
    if(!bootMessage.hidden) bootMessage.textContent='初始化失败。请确认已完整解压，再从根目录启动本地服务。'
  })
  setTimeout(()=>{
    if (!bootMessage.hidden) bootMessage.textContent='尚未加载完成。请核对本地服务和随包 Phaser 文件。'
  },8500)
}
