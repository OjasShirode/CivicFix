// ---------- Navbar, scroll progress, back-to-top ----------
const nav = document.getElementById('mainNav');
const bar = document.getElementById('scrollBar');
const toTop = document.getElementById('toTop');

window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const h = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', y > 50);
    bar.style.width = (y / h * 100) + '%';
    toTop.classList.toggle('show', y > 500);
});

// ---------- Typing effect ----------
const words = ['pothole on your road', 'garbage pile-up', 'water pipe leakage', 'broken streetlight', 'blocked drainage'];
const typedEl = document.getElementById('typed');
let w = 0, c = 0, deleting = false;

function type() {
    const word = words[w];
    typedEl.textContent = word.substring(0, c);
    if (!deleting && c < word.length) { c++; setTimeout(type, 80); }
    else if (!deleting) { deleting = true; setTimeout(type, 1500); }
    else if (c > 0) { c--; setTimeout(type, 40); }
    else { deleting = false; w = (w + 1) % words.length; setTimeout(type, 300); }
}
type();

// ---------- Reveal on scroll ----------
const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
        if (e.isIntersecting) {
            e.target.classList.add('show');
            if (e.target.querySelector('.timeline')) {
                e.target.querySelector('.timeline').classList.add('animate');
            }
            io.unobserve(e.target);
        }
    });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal:not(.hero .reveal)').forEach(el => io.observe(el));

// ---------- Counter animation ----------
const counterObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target;
        const target = +el.dataset.target;
        let n = 0;
        const step = Math.max(1, Math.ceil(target / 40));
        const t = setInterval(() => {
            n += step;
            if (n >= target) { n = target; clearInterval(t); }
            el.textContent = n;
        }, 40);
        counterObs.unobserve(el);
    });
}, { threshold: 0.6 });
document.querySelectorAll('.counter').forEach(el => counterObs.observe(el));

// ---------- Active nav link on scroll ----------
const sections = document.querySelectorAll('section[id], header[id]');
const links = document.querySelectorAll('.cf-nav .nav-link');
window.addEventListener('scroll', () => {
    let current = 'home';
    sections.forEach(s => { if (window.scrollY >= s.offsetTop - 120) current = s.id; });
    links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + current));
});

// ---------- Live Firebase tracking ----------
const STAGE_INDEX = {
    "Submitted": 0,
    "Under Review": 1,
    "In Progress": 2,
    "Resolved": 3
};

async function trackDemo(e) {
    e.preventDefault();
    const id = document.getElementById('trackId').value.trim().toUpperCase();
    const info = document.getElementById('trackInfo');
    if (!/^CF-\d+$/.test(id)) {
        info.className = 'small mt-2 text-warning';
        info.textContent = 'Please enter a valid ID like CF-1001.';
        return false;
    }

    info.className = 'small mt-2 text-info';
    info.textContent = 'Looking up ' + id + '...';

    try {
        const item = await window.CivicFixComplaints.getTrackingById(id);
        if (!item) {
            info.className = 'small mt-2 text-warning';
            info.textContent = 'No complaint found with ID ' + id + '.';
            return false;
        }

        const stage = STAGE_INDEX[item.status] ?? 0;
        const tl = document.getElementById('trackTimeline') || document.querySelector('.timeline');
        tl.querySelectorAll('.t-item').forEach((el, idx) => {
            el.classList.remove('done', 'current');
            if (idx < stage || (stage === 3 && idx === 3)) el.classList.add('done');
            else if (idx === stage) el.classList.add('current');
        });

        document.getElementById('tSubText').textContent = `${item.title} (${item.category} · ${item.location})`;
        document.getElementById('tRevText').textContent = stage >= 1 ? 'Reviewed by municipal administrator.' : 'Waiting for administrator review.';
        document.getElementById('tProgText').textContent = item.department && item.department !== 'Unassigned'
            ? 'Assigned to ' + item.department + '.'
            : 'Pending department assignment.';
        document.getElementById('tResText').textContent = item.status === 'Resolved'
            ? (item.adminRemarks || 'Issue resolved by the assigned department.')
            : (item.adminRemarks ? 'Latest remarks: ' + item.adminRemarks : 'Department completes the repair.');

        tl.classList.remove('animate');
        void tl.offsetWidth;
        tl.classList.add('animate');

        info.className = 'small mt-2 text-success fw-semibold';
        info.textContent = `${item.complaintId} · ${item.status} · ${item.department || 'Unassigned'}`;
    } catch (err) {
        info.className = 'small mt-2 text-danger';
        info.textContent = 'Could not fetch status: ' + (err.message || 'Check database rules.');
    }
    return false;
}