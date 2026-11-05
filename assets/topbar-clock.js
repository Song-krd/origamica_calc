(() => {
  'use strict';
  const renderClock = () => {
    const dateNode = document.getElementById('topbarCurrentDate');
    const timeNode = document.getElementById('topbarCurrentTime');
    if (!dateNode || !timeNode) return;
    const now = new Date();
    const pad = number => String(number).padStart(2, '0');
    dateNode.textContent = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
    timeNode.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    dateNode.dateTime = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    timeNode.dateTime = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  };
  renderClock();
  document.addEventListener('DOMContentLoaded', () => {
    renderClock();
    window.setInterval(renderClock, 1000);
  }, {once:true});
})();
