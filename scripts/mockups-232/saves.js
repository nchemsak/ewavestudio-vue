// Saved songs to photograph the Open list with (run in the page; then reload)
window.fillSaves = async (many) => {
	const db = await new Promise((ok, no) => { const r = indexedDB.open('ewave-studio2-db'); r.onsuccess = () => ok(r.result); r.onerror = no; });
	const all = () => new Promise((ok) => { const r = db.transaction('projects').objectStore('projects').getAll(); r.onsuccess = () => ok(r.result); });
	const one = (await all())[0], now = Date.now(), H = 36e5;
	const songs = [['Midnight on the coast road', 1, 1], ['Harbour lights', 1, 1], ['Driving 131', 1], ['Rain on a tin roof', 2], ['Glass kitchen', 0, 1], ['Long way home', 1], ['Paper boats', 3], ['Second sun', 1], ['Snow on the line', 2],
		['Blue hour', 1], ['Ferry, late', 1], ['Ten past four', 1], ['Small engine', 0], ['Moth', 1], ['Cold coffee', many ? 1 : 0], ['Kite weather', 0], ['Underpass', 2], ['Lantern', 0]];
	const t = db.transaction('projects', 'readwrite'), st = t.objectStore('projects');
	songs.forEach(([name, album, starred], i) => { const c = structuredClone(one); c.projectId = `mock-${i}`; const at = now - (i < 3 ? i * 2 * H : (i - 1) * 26 * H); c.meta = { ...c.meta, name, createdAt: at - 9 * H, updatedAt: at, ...(album ? { album } : {}), ...(starred ? { starred: true } : {}) }; if (c.data?.meta) c.data.meta.name = name; st.put(c); });
	await new Promise((ok) => { t.oncomplete = ok; });
	localStorage.setItem('ewave-studio2:albums', JSON.stringify(['Night drive', 'Rainy days', '']));
	return Object.keys(one);
};
