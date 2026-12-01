/* Realtime transport. Prototype uses the public ntfy.sh relay: no account, but rate limited.
   To move to Firebase later, replace pub and sub here and nothing else changes. */
const Net = {
  base: "https://ntfy.sh/",
  ok: true,
  pub(topic, obj) {
    return fetch(this.base + topic, { method: "POST", body: JSON.stringify(obj) })
      .then(r => { this.ok = r.ok; return r.ok; })
      .catch(() => { this.ok = false; return false; });
  },
  /* topic may be several topics joined with commas; onMsg gets (message, topic) */
  sub(topic, onMsg, onOpen) {
    const es = new EventSource(this.base + topic + "/sse");
    es.onopen = () => { if (onOpen) onOpen(); };
    es.onmessage = e => {
      try { const d = JSON.parse(e.data); if (d.message) onMsg(JSON.parse(d.message), d.topic); } catch (x) {}
    };
    return es;
  }
};
