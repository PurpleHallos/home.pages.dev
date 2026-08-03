const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    document.getElementById('clock-time').textContent = `${hh}:${mm}`;
    document.getElementById('clock-day').textContent = days[now.getDay()];
    document.getElementById('clock-date').textContent = `${now.getDate()}, ${months[now.getMonth()]}`;
}

updateClock();
setInterval(updateClock, 1000 * 30);
