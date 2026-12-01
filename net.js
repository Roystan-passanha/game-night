/* Realtime transport on Firebase Realtime Database, using its REST and streaming API (no SDK).
   Topics look like "gamenight-CODE-state|act|chat" and map to /r/CODE/state|act|chat.
   "state", "priv" and "beat" hold one value that is replaced; "act", "chat" and "draw" are queues that are appended to. */
const Net = {
  db: "https://game-night-92f94-default-rtdb.asia-southeast1.firebasedatabase.app",
  ok: true,
  at(topic) { const p = topic.split("-"); return { url: this.db + "/r/" + p[1] + "/" + p[2] + ".json", kind: p[2] }; },
  pub(topic, obj) {
    const t = this.at(topic);
    return fetch(t.url, { method: ["state", "priv", "beat"].includes(t.kind) ? "PUT" : "POST", body: JSON.stringify({ j: JSON.stringify(obj) }) })   // wrapped as a string: Firebase drops empty arrays and nulls
      .then(r => { this.ok = r.ok; return r.ok; })
      .catch(() => { this.ok = false; return false; });
  },
  get(topic) { return fetch(this.at(topic).url).then(r => r.json()).then(d => d && d.j ? JSON.parse(d.j) : null); },
  list(topic) { return fetch(this.at(topic).url).then(r => r.json()).then(d => d ? Object.values(d).map(m => JSON.parse(m.j)) : []); },
  clear(topic) { return fetch(this.at(topic).url, { method: "DELETE" }).catch(() => {}); },
  /* topics may be several joined with commas; onMsg gets (message, topic); onOpen fires when the first stream (re)connects */
  sub(topics, onMsg, onOpen) {
    return topics.split(",").map((topic, i) => {
      const t = this.at(topic);
      const whole = t.kind === "state" || t.kind === "draw";   // draw streams replay the whole picture to late joiners
      const es = new EventSource(t.url + (whole ? "" : "?orderBy=%22%24key%22&limitToLast=1"));
      if (i === 0) es.onopen = () => { if (onOpen) onOpen(); };
      const dec = m => onMsg(JSON.parse(m.j), topic);
      const on = e => {
        try {
          const d = JSON.parse(e.data); if (!d) return;
          if (d.data == null) { if (t.kind === "draw" && d.path === "/") onMsg({ k: "reset" }, topic); return; }
          if (t.kind === "state") { if (d.path === "/") dec(d.data); }
          else if (d.path === "/") Object.values(d.data).forEach(dec);
          else if (d.path.split("/").length === 2) dec(d.data);
        } catch (x) {}
      };
      es.addEventListener("put", on); es.addEventListener("patch", on);
      return es;
    });
  }
};
