"""Fills the local app (http://127.0.0.1:3200) with one demo planner and
screenshots real screens for the website. Run: python -I tools/capture.py
Needs the app preview running. Clears the demo data at the end."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = "http://127.0.0.1:3200/"
OUT = Path(__file__).resolve().parent.parent / "media"
OUT.mkdir(exist_ok=True)

SEED = r"""async () => {
  const db = await new Promise(r => { const q = indexedDB.open('sill'); q.onsuccess = () => r(q.result); });
  const names = [...db.objectStoreNames];
  const tx = db.transaction(names, 'readwrite');
  const put = (s, o) => tx.objectStore(s).put({ updatedAt: Date.now(), ...o });
  const day = 864e5, now = new Date(), t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const key = d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const ago = n => new Date(+t0 - n * day);
  const at = (n, h, m = 0) => +t0 + n * day + (h * 60 + m) * 6e4;
  for (const n of names) if (n !== 'erased') tx.objectStore(n).clear();

  put('settings', { id: 'me', name: 'Sam', theme: 'linen', sounds: false, onboarded: true, waterGoal: 8, weekStart: 1, currency: 'USD' });

  const habits = [['Morning walk', 'tulip', 'body'], ['Read 10 pages', 'fern', 'mind'], ['Tidy my desk', 'cactus', 'home'], ['Call a friend', 'tulip', 'people']];
  habits.forEach(([name, plantType, area], j) => {
    put('habits', { id: 'h' + j, name, plantType, area, days: [0,1,2,3,4,5,6], target: 1, order: j, archived: 0, createdAt: +ago(200) });
    for (let i = 1; i < 190 - j * 30; i++) if (i < 40 - j * 6 || (i * 7 + j * 3) % 9 > 1) put('checkins', { id: `c${j}-${i}`, habitId: 'h' + j, date: key(ago(i)), value: 1 });
    if (j < 4) put('checkins', { id: `c${j}-0`, habitId: 'h' + j, date: key(t0), value: 1 });
  });

  const wd = (now.getDay() + 6) % 7; // 0 = Monday
  const ev = [[0, 9, 30, 'Team stand-up', 'work', 30], [0, 13, 0, 'Lunch with Priya', 'people', 60], [1, 18, 0, 'Pottery class', 'mind', 90],
    [2, 8, 0, 'Dentist', 'body', 45], [3, 11, 0, 'Project review', 'work', 60], [4, 19, 30, 'Movie night', 'people', 120],
    [5, 10, 0, 'Farmers market', 'home', 90], [6, 16, 0, 'Call Mom', 'people', 30], [-wd + 1, 10, 0, 'Design sprint', 'work', 120],
    [-wd + 3, 17, 30, 'Yoga', 'body', 60], [-wd + 5, 12, 0, 'Brunch with Leo', 'people', 90]];
  ev.forEach(([d, h, m, title, area, min], i) => put('events', { id: 'e' + i, title, area, allDay: false, start: at(d, h, m), end: at(d, h, m) + min * 6e4 }));

  [['Book train tickets', 'today', 0], ['Water the herbs', 'today', 1], ['Reply to Ava', 'today', 0], ['Order birthday gift', 'inbox', 0],
   ['Plan weekend trip', 'someday', 0], ['Return library books', 'inbox', 0]].forEach(([title, list, done], i) =>
    put('tasks', { id: 't' + i, title, list, done, due: list === 'today' ? key(t0) : undefined, doneAt: done ? Date.now() : undefined }));

  put('goals', { id: 'g1', title: 'Run a 10K', year: now.getFullYear(), area: 'body', progress: 60, nextStep: 'Long run on Sunday',
    milestones: [{ id: 'm1', label: 'Run 3K without stopping', done: true }, { id: 'm2', label: 'Run 5K', done: true }, { id: 'm3', label: 'Run 8K', done: false }, { id: 'm4', label: 'Race day', done: false }] });
  put('goals', { id: 'g2', title: 'Save for a trip to Japan', year: now.getFullYear(), area: 'money', progress: 35, nextStep: 'Move $200 to savings' });

  const prompts = ['What made today feel lighter?', 'One small win from today', 'What are you looking forward to?'];
  const texts = ['Slow morning, coffee by the window. Finished the chapter I started last week and actually enjoyed the quiet.',
    'Long walk after work. The light on the hills was unreal. Felt calmer than I have in a while.',
    'Busy day, but I kept my desk tidy and that small thing helped more than I expected.'];
  for (let i = 0; i < 21; i++) {
    put('moods', { id: 'mo' + i, date: key(ago(i)), face: [3, 4, 3, 2, 4, 3, 4][i % 7], energy: [3, 4, 2, 3, 4, 3, 5][i % 7] });
    put('sleep', { id: 'sl' + i, date: key(ago(i)), hours: [7.5, 8, 6.5, 7, 8.5, 7, 6][i % 7], quality: 4 });
    put('water', { id: 'w' + i, date: key(ago(i)), glasses: i === 0 ? 5 : 5 + (i % 4) });
    if (i < 12) put('journal', { id: 'j' + i, date: key(ago(i)), prompt: prompts[i % 3], text: texts[i % 3], goodThings: [['Fresh bread', 'A text from Leo', 'Sunlight'], ['Finished a book'], ['Quiet evening', 'Good tea']][i % 3] });
  }

  const month = key(t0).slice(0, 7);
  [['Total', 2400], ['Food', 500], ['Home', 1200], ['Fun', 200]].forEach(([category, limit], i) => put('budgets', { id: 'b' + i, month, category, limit }));
  [[1, 'in', 'Salary', 4200, 'Salary'], [1, 'out', 'Home', 1150, 'Rent'], [3, 'out', 'Food', 86, 'Groceries'], [5, 'out', 'Fun', 32, 'Cinema'],
   [6, 'out', 'Food', 24, 'Lunch'], [8, 'out', 'Transport', 45, 'Train pass'], [9, 'out', 'Food', 64, 'Groceries'], [11, 'out', 'Health', 30, 'Pharmacy']]
    .forEach(([d, type, category, amount, note], i) => { const dt = new Date(now.getFullYear(), now.getMonth(), Math.min(d, now.getDate())); put('money', { id: 'mn' + i, date: key(dt), type, category, amount, note }); });
  for (let j = 1; j <= 5; j++) for (const type of ['in', 'out']) put('money', { id: `mh${type}${j}`, date: key(new Date(now.getFullYear(), now.getMonth() - j, 2)), type, category: type === 'in' ? 'Salary' : 'Other', amount: type === 'in' ? 4200 : 2300 + (j % 3) * 400 });

  const books = [['The Salt Road', 'E. Lake', 320, 106, '#365778', 'reading'], ['A Small Garden', 'M. Lane', 240, 196, '#ac5943', 'reading'],
    ['Wild Roses', 'M. Lane', 280, 280, '#594e86', 'done'], ['Field Notes', 'R. Marsh', 210, 210, '#764560', 'done'], ['The Quiet Sea', 'E. Lake', 300, 0, '#986525', 'want'],
    ['Summer Sky', 'J. Hart', 260, 0, '#44736c', 'want'], ['Pine Light', 'A. Reyes', 190, 0, '#873e42', 'want'], ['Wind Atlas', 'R. Marsh', 350, 350, '#594e86', 'done'],
    ['Tide Lines', 'K. Moon', 230, 0, '#385638', 'want'], ['Paper Moons', 'L. Gray', 200, 0, '#44736c', 'want']];
  books.forEach(([title, author, pages, pagesRead, colour, status], i) => put('books', { id: 'bk' + i, title, author, pages, pagesRead, colour, status, startedAt: +ago(30), finishedAt: status === 'done' ? +ago(10 + i * 9) : undefined }));

  [['Morning light in a home of my own', 0], ['See the cherry blossoms in Kyoto', 1], ['Run my first 10K', 2], ['A garden full of tomatoes', 3], ['Read 24 books this year', 4], ['Learn to throw a bowl', 5]]
    .forEach(([caption, art], i) => put('visions', { id: 'v' + i, caption, art, order: i, tilt: [-3, 2, -1, 3][i % 4], large: i === 1 }));

  [['Gift ideas', 'Ava: film camera\nLeo: pottery class voucher', ['people']], ['Recipes to try', 'Miso soup, lemon pasta, banana bread', ['home']], ['Trip list', 'Passport, adapter, rain jacket', ['travel']]]
    .forEach(([title, body, tags], i) => put('notes', { id: 'n' + i, title, body, tags, pinned: i === 0, color: i }));

  const mon = new Date(+t0 - wd * day);
  put('resets', { id: 'r1', weekStart: key(new Date(+mon - 7 * day)), wentWell: 'Walked five mornings and read two chapters.', canWait: 'Reorganising the closet.', nextWeek: 'Book the dentist, plan the market trip.', step: 4, finishedAt: +ago(wd + 1), focus: 'body' });
  await new Promise(r => tx.oncomplete = r); db.close();
}"""

CLEAR = r"""async () => { await new Promise(r => { const q = indexedDB.deleteDatabase('sill'); q.onsuccess = q.onerror = q.onblocked = () => r(); }); localStorage.clear(); }"""


def webp(png: Path, q=84):
    im = Image.open(png).convert("RGB")
    im.save(png.with_suffix(".webp"), "WEBP", quality=q, method=6)
    png.unlink()


with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    c = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2)
    t = c.new_page()
    import datetime
    now = datetime.datetime.now()
    t.clock.set_fixed_time(now.replace(hour=9, minute=20, second=0, microsecond=0))
    t.set_default_timeout(15000)
    t.on("pageerror", lambda e: print("PAGE ERROR", e))
    t.goto(ROOT)
    t.wait_for_timeout(2000)
    t.evaluate(SEED)
    t.goto(ROOT + "forest/")
    t.wait_for_timeout(1500)
    try:
        t.get_by_label("Dismiss", exact=True).click(timeout=4000)
    except Exception as e:
        print("no toast", e)

    def shot(path, name, wait=None, full=False, clip=None, phone=False):
        t.goto(ROOT + path)
        t.wait_for_load_state("networkidle")
        if wait:
            t.locator(wait).first.wait_for()
        t.wait_for_timeout(900)
        f = OUT / (name + ".png")
        t.screenshot(path=str(f), full_page=full, clip=clip)
        webp(f)
        print("saved", name)

    shot("", "today")
    shot("calendar/", "calendar")
    shot("habits/", "habits")
    shot("journal/", "journal")
    shot("money/", "money")
    shot("shelf/", "shelf")
    shot("board/", "board")
    shot("forest/", "forest")
    shot("reset/", "reset")
    t.set_viewport_size({"width": 390, "height": 844})
    shot("", "today-phone")
    shot("habits/", "habits-phone")
    shot("journal/", "journal-phone")
    t.evaluate(CLEAR)
    b.close()
