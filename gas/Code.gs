/** @OnlyCurrentDoc */
// 2026 CULTURE DNA — Apps Script 백엔드 (자동 생성 파일: app/gas-src 를 고친 뒤 npm run build:gas)
// 이 스크립트는 붙어 있는 스프레드시트 하나만 읽고 씁니다.
var CDNA = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // gas-src/main.ts
  var main_exports = {};
  __export(main_exports, {
    adminDeleteRoom: () => adminDeleteRoom,
    doGet: () => doGet,
    doPost: () => doPost,
    purgeExpiredDaily: () => purgeExpiredDaily,
    safeCell: () => safeCell,
    setup: () => setup
  });

  // src/engine/score.ts
  var clamp01 = (n) => Math.max(0, Math.min(1, n));
  var round1 = (n) => Math.round(n * 10) / 10;
  var NICHE_VALUE = { national: 0, generation: 0.5, niche: 1 };
  function isKnown(a) {
    return !!a && a.a >= 1;
  }
  function trendAnswer(answers, qid) {
    const v = answers[qid];
    return v && v.kind === "trend" ? v.v : void 0;
  }
  function engagementOf(t) {
    if (!t) return 0;
    const aw = t.a / 2;
    const x = t.x ? 1 : 0;
    const p = t.p === 1 ? 1 : 0;
    return 0.35 * aw + 0.35 * x + 0.3 * p;
  }
  function smoothed(hits, n, prior) {
    return (hits + prior * 0.5) / (n + prior);
  }
  function computeMetrics(pack, answers) {
    const trends = pack.questions.filter((q) => q.kind === "trend");
    let answered = 0;
    for (const q of pack.questions) {
      const a = answers[q.id];
      if (a && a.kind !== "skip") answered++;
    }
    let awSum = 0, awN = 0;
    let known = 0, tried = 0, liked = 0, prefN = 0;
    let unknown = 0, curious = 0;
    let early = 0, timingN = 0, why = 0, opinionN = 0;
    let nicheW = 0, engagedW = 0;
    const highlights = [];
    const domains = pack.domains.map((d) => {
      const qs = trends.filter((q) => q.domain === d.id);
      let dAw = 0, dN = 0, dKnown = 0, dTried = 0, dPref = 0, dPrefN = 0, dEng = 0;
      for (const q of qs) {
        const t = trendAnswer(answers, q.id);
        if (!t) continue;
        dN++;
        dAw += t.a / 2;
        dEng += engagementOf(t);
        if (isKnown(t)) {
          dKnown++;
          if (t.x) dTried++;
          if (t.p !== void 0) {
            dPref += t.p;
            dPrefN++;
          }
        }
      }
      return {
        domain: d.id,
        asked: qs.length,
        answered: dN,
        awareness: dN ? dAw / dN : 0,
        experience: dKnown ? dTried / dKnown : 0,
        experienceAll: dN ? dTried / dN : 0,
        preference: dPrefN ? dPref / dPrefN : null,
        engagement: dN ? dEng / dN : 0
      };
    });
    for (const q of trends) {
      const t = trendAnswer(answers, q.id);
      if (!t) continue;
      awSum += t.a / 2;
      awN++;
      if (isKnown(t)) {
        known++;
        if (t.x) tried++;
        if (t.p !== void 0) {
          prefN++;
          if (t.p === 1) liked++;
        }
        const engagedItem = t.x || t.p === 1;
        if (engagedItem) {
          engagedW++;
          nicheW += NICHE_VALUE[q.reach];
        }
        if (t.t) {
          timingN++;
          if (t.t === "early") early++;
        }
        if (t.o) {
          opinionN++;
          if (t.o === "why") why++;
        }
        if (t.p === -1 && t.a === 2) highlights.push({ qid: q.id, tag: "known_disliked" });
        else if (t.p === -1) highlights.push({ qid: q.id, tag: "known_disliked" });
        if (t.a === 2 && !t.x) highlights.push({ qid: q.id, tag: "known_not_tried" });
        if (t.t === "early") highlights.push({ qid: q.id, tag: "early_adopter" });
        if (q.reach === "niche" && t.p === 1) highlights.push({ qid: q.id, tag: "loved_niche" });
        if (t.x && t.p === 1) highlights.push({ qid: q.id, tag: "loved" });
        if (t.o === "why") highlights.push({ qid: q.id, tag: "why_trend" });
        if (q.reach === "national" && t.p === 0 && !t.x) highlights.push({ qid: q.id, tag: "skipped_mainstream" });
      } else {
        unknown++;
        if (t.c) {
          curious++;
          highlights.push({ qid: q.id, tag: "unknown_curious" });
        }
        if (q.reach === "national") highlights.push({ qid: q.id, tag: "skipped_mainstream" });
      }
    }
    const eng = domains.map((d) => d.engagement + 0.02);
    const total = eng.reduce((s, v) => s + v, 0);
    let H = 0;
    for (const e of eng) {
      const p = e / total;
      H -= p * Math.log(p);
    }
    const evenness = H / Math.log(eng.length);
    const ranked = domains.filter((d) => d.answered > 0).slice().sort((a, b) => b.engagement - a.engagement || a.domain.localeCompare(b.domain));
    const topDomain = ranked.length ? ranked[0].domain : null;
    const lowDomain = ranked.length > 1 ? ranked[ranked.length - 1].domain : null;
    return {
      packId: pack.id,
      packVersion: pack.version,
      answeredCount: answered,
      trendCount: awN,
      awareness: awN ? awSum / awN : 0,
      experience: known ? tried / known : 0,
      experienceAll: awN ? tried / awN : 0,
      likeRate: prefN ? liked / prefN : null,
      curiosityRate: unknown ? curious / unknown : null,
      earlyRate: timingN ? early / timingN : null,
      whyRate: opinionN ? why / opinionN : null,
      evenness,
      nicheShare: engagedW ? nicheW / engagedW : 0,
      domains,
      topDomain,
      lowDomain,
      highlights
    };
  }
  function itemSignals(pack, answers, prior) {
    var _a;
    const trends = pack.questions.filter((q) => q.kind === "trend");
    let known = 0, tried = 0;
    let vibeSum = 0, vibeN = 0;
    let pathSum = 0, pathN = 0;
    const dEng = {};
    for (const q of trends) {
      const t = trendAnswer(answers, q.id);
      if (!t) continue;
      (dEng[_a = q.domain] || (dEng[_a] = [])).push(engagementOf(t));
      if (isKnown(t)) {
        if (t.x !== void 0) {
          known++;
          if (t.x) tried++;
        }
        if (t.p !== void 0) {
          vibeN++;
          vibeSum += t.p === 1 ? 1 : t.p === 0 ? 0.4 : 0;
        }
        if (t.o) {
          vibeN++;
          vibeSum += t.o === "worthy" ? 1 : 0;
        }
        if (t.x || t.p === 1) {
          pathN++;
          pathSum += NICHE_VALUE[q.reach];
        }
        if (t.t === "early") {
          pathN++;
          pathSum += 1;
        } else if (t.t === "late") {
          pathN++;
          pathSum += 0;
        }
      } else if (t.c !== void 0) {
        vibeN += 0.3;
        vibeSum += t.c ? 0.3 * 0.85 : 0.3 * 0.4;
      }
    }
    const doms = pack.domains.map((d) => {
      const arr = dEng[d.id] || [];
      return arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;
    });
    const sum = doms.reduce((s, v) => s + v, 0);
    const sorted = doms.slice().sort((a, b) => b - a);
    const top2 = sum > 0 ? (sorted[0] + sorted[1]) / sum : 2 / doms.length;
    const rangeS = 1 - top2;
    const rangeN = Math.min(sum * 4, 12);
    return {
      act: { s: smoothed(tried, known, prior), n: known },
      vibe: { s: (vibeSum + prior * 0.5) / (vibeN + prior), n: vibeN },
      range: { s: rangeS, n: rangeN },
      // L(광장)이 양수 글자: 마니아도가 낮을수록 L
      path: { s: 1 - (pathSum + prior * 0.5) / (pathN + prior), n: pathN }
    };
  }
  function choiceSignals(pack, answers) {
    var _a, _b;
    const acc = {};
    for (const q of pack.questions) {
      if (q.kind !== "balance" && q.kind !== "pick") continue;
      const a = answers[q.id];
      if (!a) continue;
      const ids = a.kind === "balance" ? [a.v] : a.kind === "pick" ? a.v : [];
      const axesInQ = /* @__PURE__ */ new Set();
      for (const o of q.options) for (const k of Object.keys(o.axis || {})) axesInQ.add(k);
      for (const ax of axesInQ) {
        let v = 0;
        for (const id2 of ids) {
          const o = q.options.find((x) => x.id === id2);
          v += (_b = (_a = o == null ? void 0 : o.axis) == null ? void 0 : _a[ax]) != null ? _b : 0;
        }
        if (q.kind === "pick") v = Math.max(-1, Math.min(1, v));
        acc[ax] || (acc[ax] = { sum: 0, n: 0 });
        acc[ax].sum += v;
        acc[ax].n += 1;
      }
    }
    const out2 = {};
    for (const [k, { sum, n }] of Object.entries(acc)) out2[k] = n ? clamp01((sum / n + 1) / 2) : null;
    return out2;
  }
  function scoreAxes(pack, answers, rules) {
    const items = itemSignals(pack, answers, rules.prior);
    const choices = choiceSignals(pack, answers);
    return rules.axes.map((ax) => {
      const cal = rules.calibration[ax.id];
      const it = items[ax.id];
      const z = clamp01(0.5 + (it.s - cal.center) / (2 * cal.spread));
      const confidence = clamp01(it.n / cal.fullAt);
      const b = choices[ax.id];
      let combined;
      if (b === null || b === void 0) {
        combined = 0.5 + (z - 0.5) * confidence;
      } else {
        const wi = rules.itemWeight * confidence;
        combined = wi * z + (1 - wi) * b;
      }
      const score = round1(combined * 100);
      const letter = score > 50 ? ax.pos.letter : score < 50 ? ax.neg.letter : ax.tieBreak === "pos" ? ax.pos.letter : ax.neg.letter;
      return { id: ax.id, score, letter, borderline: Math.abs(score - 50) < rules.borderline, confidence: round1(confidence * 100) / 100 };
    });
  }
  function hashAnswers(answers) {
    const canon = JSON.stringify(Object.keys(answers).sort().map((k) => [k, answers[k]]));
    let h = 2166136261;
    for (let i = 0; i < canon.length; i++) {
      h ^= canon.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
  }
  function scorePersonal(pack, answers, rules) {
    const clean = sanitizeAnswers(pack, answers);
    const axes = scoreAxes(pack, clean, rules);
    return {
      code: axes.map((a) => a.letter).join(""),
      axes,
      metrics: computeMetrics(pack, clean),
      answerHash: hashAnswers(clean)
    };
  }
  function sanitizeAnswers(pack, raw) {
    const out2 = {};
    if (!raw || typeof raw !== "object") return out2;
    const r = raw;
    for (const q of pack.questions) {
      const v = r[q.id];
      if (!v || typeof v !== "object") continue;
      if (v.kind === "skip") {
        out2[q.id] = { kind: "skip" };
        continue;
      }
      if (q.kind === "trend" && v.kind === "trend" && v.v && typeof v.v === "object") {
        const t = v.v;
        const a = t.a === 0 || t.a === 1 || t.a === 2 ? t.a : null;
        if (a === null) continue;
        const ans = { a };
        if (a >= 1) {
          if (typeof t.x === "boolean") ans.x = t.x;
          if (t.p === 1 || t.p === 0 || t.p === -1) ans.p = t.p;
          if (q.extra === "timing" && (t.t === "early" || t.t === "late" || t.t === "never")) ans.t = t.t;
          if (q.extra === "opinion" && (t.o === "worthy" || t.o === "why")) ans.o = t.o;
        } else if (typeof t.c === "boolean") ans.c = t.c;
        out2[q.id] = { kind: "trend", v: ans };
      } else if (q.kind === "balance" && v.kind === "balance" && typeof v.v === "string") {
        if (q.options.some((o) => o.id === v.v)) out2[q.id] = { kind: "balance", v: v.v };
      } else if (q.kind === "pick" && v.kind === "pick" && Array.isArray(v.v)) {
        const ids = [...new Set(v.v.filter((x) => typeof x === "string" && q.options.some((o) => o.id === x)))].slice(0, q.max);
        if (ids.length) out2[q.id] = { kind: "pick", v: ids };
      } else if (q.kind === "text" && v.kind === "text" && typeof v.v === "string") {
        const s = v.v.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, q.maxLength);
        if (s) out2[q.id] = { kind: "text", v: s };
      }
    }
    return out2;
  }

  // src/engine/group.ts
  var MIN_N = 3;
  function vectorOf(pack, answers) {
    const v = [];
    for (const q of pack.questions) {
      if (q.kind !== "trend") continue;
      const t = trendAnswer(answers, q.id);
      if (!t) {
        v.push(0, 0, 0);
        continue;
      }
      v.push(t.a / 2 - 0.5, t.x ? 0.5 : -0.5 * (t.a > 0 ? 1 : 0.4), t.p === void 0 ? 0 : t.p * 0.8);
    }
    return v;
  }
  function cosine(a, b) {
    let dot = 0, na = 0, nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    if (na === 0 || nb === 0) return 0;
    return dot / Math.sqrt(na * nb);
  }
  function pca2(vectors) {
    const n = vectors.length;
    if (n === 0) return [];
    if (n === 1) return [[0, 0]];
    const d = vectors[0].length;
    const mean = new Array(d).fill(0);
    for (const v of vectors) for (let i = 0; i < d; i++) mean[i] += v[i] / n;
    const X = vectors.map((v) => v.map((x, i) => x - mean[i]));
    const comps = [];
    const project = (w) => X.map((r) => r.reduce((s2, x, i) => s2 + x * w[i], 0));
    for (let c = 0; c < 2; c++) {
      let w = new Array(d).fill(0).map((_, i) => Math.sin(i * 1.7 + c * 0.9 + 1));
      for (let it = 0; it < 80; it++) {
        const p = project(w);
        const nw = new Array(d).fill(0);
        for (let r = 0; r < n; r++) for (let i = 0; i < d; i++) nw[i] += X[r][i] * p[r];
        for (const prev of comps) {
          const dot = nw.reduce((s2, x, i) => s2 + x * prev[i], 0);
          for (let i = 0; i < d; i++) nw[i] -= dot * prev[i];
        }
        const norm = Math.sqrt(nw.reduce((s2, x) => s2 + x * x, 0)) || 1;
        w = nw.map((x) => x / norm);
      }
      const k = w.findIndex((x) => Math.abs(x) > 1e-9);
      if (k >= 0 && w[k] < 0) w = w.map((x) => -x);
      comps.push(w);
    }
    const p1 = project(comps[0]), p2 = project(comps[1]);
    const s = Math.max(...p1.map(Math.abs), ...p2.map(Math.abs), 1e-9);
    return p1.map((x, i) => [x / s, p2[i] / s]);
  }
  function computeGroup(pack, members, axisIds) {
    const trends = pack.questions.filter((q) => q.kind === "trend");
    const n = members.length;
    const small = n < MIN_N;
    const items = trends.map((q) => {
      let resp = 0, aware = 0, deep = 0, tried = 0, like = 0, dislike = 0, prefN = 0, unaware = 0, curious = 0;
      for (const m of members) {
        const t = trendAnswer(m.answers, q.id);
        if (!t) continue;
        resp++;
        if (isKnown(t)) {
          aware++;
          if (t.a === 2) deep++;
          if (t.x) tried++;
          if (t.p !== void 0) {
            prefN++;
            if (t.p === 1) like++;
            if (t.p === -1) dislike++;
          }
        } else {
          unaware++;
          if (t.c) curious++;
        }
      }
      const likeRate = prefN ? like / prefN : null;
      const dislikeRate = prefN ? dislike / prefN : null;
      const polarization = prefN >= MIN_N ? Math.min(like, dislike) * 2 / prefN : null;
      return {
        qid: q.id,
        title: q.title,
        domain: q.domain,
        emoji: q.emoji,
        n: resp,
        awareRate: resp ? aware / resp : 0,
        deepRate: resp ? deep / resp : 0,
        triedRate: resp ? tried / resp : 0,
        triedAmongAware: aware ? tried / aware : 0,
        likeRate,
        dislikeRate,
        polarization,
        gap: resp ? aware / resp - tried / resp : 0,
        curiousAmongUnaware: unaware ? curious / unaware : null
      };
    });
    const domains = pack.domains.map((d) => {
      const ds = members.map((m) => m.result.metrics.domains.find((x) => x.domain === d.id)).filter((x) => x && x.answered > 0);
      const k = ds.length;
      return {
        domain: d.id,
        awareness: k ? ds.reduce((s, x) => s + x.awareness, 0) / k : 0,
        experience: k ? ds.reduce((s, x) => s + x.experienceAll, 0) / k : 0,
        n: k
      };
    });
    const axisAvg = axisIds.map((id2) => ({
      id: id2,
      score: n ? Math.round(members.reduce((s, m) => {
        var _a, _b;
        return s + ((_b = (_a = m.result.axes.find((a) => a.id === id2)) == null ? void 0 : _a.score) != null ? _b : 50);
      }, 0) / n * 10) / 10 : 50
    }));
    const typeCounts = {};
    for (const m of members) typeCounts[m.result.code] = (typeCounts[m.result.code] || 0) + 1;
    const counts = Object.values(typeCounts).sort((a, b) => b - a);
    const distinct = counts.length;
    let distribution = "diverse";
    if (n < 4) distribution = "tiny";
    else if (counts[0] / n >= 0.4) distribution = "concentrated";
    else if (distinct <= Math.ceil(n / 3)) distribution = "clustered";
    const withN = items.filter((i) => i.n >= MIN_N);
    const byTitle = (a, b) => a.qid.localeCompare(b.qid);
    const topKnown = small ? [] : withN.slice().sort((a, b) => b.awareRate - a.awareRate || b.deepRate - a.deepRate || byTitle(a, b)).slice(0, 5);
    const leastKnown = small ? [] : withN.slice().sort((a, b) => a.awareRate - b.awareRate || a.deepRate - b.deepRate || byTitle(a, b)).slice(0, 5);
    const mostPolarizing = small ? [] : withN.filter((i) => {
      var _a;
      return ((_a = i.polarization) != null ? _a : 0) >= 0.3;
    }).sort((a, b) => {
      var _a, _b;
      return ((_a = b.polarization) != null ? _a : 0) - ((_b = a.polarization) != null ? _b : 0) || byTitle(a, b);
    }).slice(0, 5);
    const knownNotTried = small ? [] : withN.filter((i) => i.awareRate >= 0.6).sort((a, b) => b.gap - a.gap || byTitle(a, b)).slice(0, 5);
    const consensusLoved = small ? [] : withN.filter((i) => {
      var _a;
      return ((_a = i.likeRate) != null ? _a : 0) >= 0.6 && i.awareRate >= 0.5;
    }).sort((a, b) => {
      var _a, _b;
      return ((_a = b.likeRate) != null ? _a : 0) - ((_b = a.likeRate) != null ? _b : 0) || byTitle(a, b);
    }).slice(0, 5);
    const rareTastes = [];
    if (n >= 5) {
      for (const q of trends) {
        const lovers = members.filter((m) => {
          var _a;
          return ((_a = trendAnswer(m.answers, q.id)) == null ? void 0 : _a.p) === 1;
        });
        const knowers = members.filter((m) => isKnown(trendAnswer(m.answers, q.id)));
        if (lovers.length === 1 && knowers.length >= MIN_N && lovers[0].shareDetails) {
          rareTastes.push({ memberId: lovers[0].id, qid: q.id, title: q.title });
        }
      }
    }
    const vecs = members.map((m) => vectorOf(pack, m.answers));
    const P = members.map((m) => trends.map((q) => {
      var _a, _b;
      return (_b = (_a = trendAnswer(m.answers, q.id)) == null ? void 0 : _a.p) != null ? _b : 0;
    }));
    const cands = [];
    for (let i = 0; i < n; i++) {
      if (!members[i].shareProfile) continue;
      for (let j = i + 1; j < n; j++) {
        if (!members[j].shareProfile) continue;
        let shared = 0;
        const pi = P[i], pj = P[j];
        for (let k = 0; k < pi.length; k++) if (pi[k] === 1 && pj[k] === 1) shared++;
        cands.push({ i, j, sim: Math.round(cosine(vecs[i], vecs[j]) * 1e3) / 1e3, shared, key: members[i].id + members[j].id });
      }
    }
    const toPair = (c) => {
      const sharedLikes = [], clashes = [];
      trends.forEach((q, k) => {
        const pa = P[c.i][k], pb = P[c.j][k];
        if (pa === 1 && pb === 1) sharedLikes.push(q.id);
        if (pa === 1 && pb === -1 || pa === -1 && pb === 1) clashes.push(q.id);
      });
      return { a: members[c.i].id, b: members[c.j].id, similarity: c.sim, sharedLikes, clashes };
    };
    const similarPairs = small ? [] : cands.slice().sort((a, b) => b.sim - a.sim || a.key.localeCompare(b.key)).slice(0, 3).map(toPair);
    const differentPairs = small ? [] : cands.slice().sort((a, b) => a.sim - b.sim || a.key.localeCompare(b.key)).slice(0, 3).map(toPair);
    const codeDiff = (x, y) => [...x].filter((c, i) => c !== y[i]).length;
    const surprisePairs = small ? [] : cands.filter((c) => c.shared >= 3 && codeDiff(members[c.i].result.code, members[c.j].result.code) >= 2).sort((a, b) => b.shared - a.shared || b.sim - a.sim).slice(0, 3).map(toPair);
    const coords = pca2(vecs);
    const map = members.map((m, i) => {
      var _a, _b, _c, _d;
      return { id: m.id, x: (_b = (_a = coords[i]) == null ? void 0 : _a[0]) != null ? _b : 0, y: (_d = (_c = coords[i]) == null ? void 0 : _c[1]) != null ? _d : 0 };
    });
    const domainChampions = small ? [] : pack.domains.map((d) => {
      var _a, _b;
      let best = null;
      for (const m of members) {
        if (!m.shareProfile) continue;
        const e = (_b = (_a = m.result.metrics.domains.find((x) => x.domain === d.id)) == null ? void 0 : _a.engagement) != null ? _b : 0;
        if (!best || e > best.engagement) best = { memberId: m.id, engagement: e };
      }
      return best ? { domain: d.id, ...best } : null;
    }).filter((x) => !!x && x.engagement > 0);
    return {
      memberCount: n,
      submittedCount: n,
      small,
      items,
      domains,
      axisAvg,
      typeCounts,
      distribution,
      topKnown,
      leastKnown,
      mostPolarizing,
      knownNotTried,
      consensusLoved,
      rareTastes,
      similarPairs,
      differentPairs,
      surprisePairs,
      map,
      domainChampions
    };
  }
  function roomContextAll(pack, members) {
    var _a;
    const n = members.length;
    const out2 = {};
    if (n < MIN_N) return out2;
    const trends = pack.questions.filter((q) => q.kind === "trend");
    const T = members.map((m) => trends.map((q) => trendAnswer(m.answers, q.id)));
    const like = trends.map((_, k) => T.filter((r) => {
      var _a2;
      return ((_a2 = r[k]) == null ? void 0 : _a2.p) === 1;
    }).length);
    const dis = trends.map((_, k) => T.filter((r) => {
      var _a2;
      return ((_a2 = r[k]) == null ? void 0 : _a2.p) === -1;
    }).length);
    const knowers = trends.map((_, k) => T.filter((r) => isKnown(r[k])).length);
    const typeN = /* @__PURE__ */ new Map();
    for (const m of members) typeN.set(m.result.code, ((_a = typeN.get(m.result.code)) != null ? _a : 0) + 1);
    const rankOf = (key) => {
      const sorted = members.slice().sort((a, b) => key(b) - key(a));
      const pos = /* @__PURE__ */ new Map();
      sorted.forEach((m, i) => {
        if (!pos.has(m.id)) pos.set(m.id, i);
      });
      return pos;
    };
    const awPos = rankOf((m) => m.result.metrics.awareness);
    const exPos = rankOf((m) => m.result.metrics.experienceAll);
    const vecs = members.map((m) => vectorOf(pack, m.answers));
    const twin = new Array(n).fill(-1);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const c = cosine(vecs[i], vecs[j]);
      if (c > twin[i]) twin[i] = c;
      if (c > twin[j]) twin[j] = c;
    }
    members.forEach((me, i) => {
      var _a2;
      let rareLikes = 0, minoritySides = 0;
      trends.forEach((_, k) => {
        const mine = T[i][k];
        if ((mine == null ? void 0 : mine.p) === 1 && like[k] === 1 && knowers[k] >= MIN_N) rareLikes++;
        if (like[k] >= 2 && dis[k] >= 2 && ((mine == null ? void 0 : mine.p) === 1 || (mine == null ? void 0 : mine.p) === -1)) {
          const mySide = mine.p === 1 ? like[k] : dis[k], other = mine.p === 1 ? dis[k] : like[k];
          if (mySide < other) minoritySides++;
        }
      });
      const sameType = (_a2 = typeN.get(me.result.code)) != null ? _a2 : 0;
      out2[me.id] = {
        "room.n": n,
        "room.sameType": sameType,
        "room.sameTypeShare": sameType / n,
        "room.rareLikes": rareLikes,
        "room.minoritySides": minoritySides,
        "room.awRankPct": n > 1 ? awPos.get(me.id) / (n - 1) : 0,
        "room.exRankPct": n > 1 ? exPos.get(me.id) / (n - 1) : 0,
        "room.twinSim": Math.round(twin[i] * 100) / 100
      };
    });
    return out2;
  }
  function toPublicGroup(pack, members, stats2) {
    const alias = /* @__PURE__ */ new Map();
    let k = 0;
    for (const m of members) if (!m.shareProfile) alias.set(m.id, `anon-${++k}`);
    const hide = (id2) => {
      var _a;
      return (_a = alias.get(id2)) != null ? _a : id2;
    };
    const s = {
      ...stats2,
      map: stats2.map.map((p) => ({ ...p, id: hide(p.id) }))
    };
    const tmiQ = pack.questions.find((q) => q.kind === "text");
    const people = members.filter((m) => m.shareProfile).map((m) => {
      const t = tmiQ ? m.answers[tmiQ.id] : void 0;
      return {
        id: m.id,
        nickname: m.nickname,
        avatar: m.avatar,
        code: m.result.code,
        axes: m.result.axes.map((a) => ({ id: a.id, score: a.score })),
        tmi: m.shareDetails && t && t.kind === "text" ? t.v : null
      };
    });
    return { stats: s, people, anonymousCount: alias.size };
  }

  // src/packs/culture-2026/survey.json
  var survey_default = {
    id: "culture-2026",
    version: 1,
    title: "2026 CULTURE DNA",
    year: 2026,
    domains: [
      { id: "screen", label: "영화·OTT·예능", short: "영상", emoji: "🎬" },
      { id: "music", label: "음악·아이돌·공연", short: "음악", emoji: "🎧" },
      { id: "style", label: "패션·뷰티", short: "스타일", emoji: "👟" },
      { id: "food", label: "음식·디저트", short: "음식", emoji: "🍰" },
      { id: "net", label: "SNS·밈·유행어", short: "인터넷", emoji: "📱" },
      { id: "issue", label: "스포츠·테크·이슈", short: "이슈", emoji: "⚽" },
      { id: "life", label: "여행·취미·라이프", short: "라이프", emoji: "✈️" }
    ],
    questions: [
      { kind: "trend", id: "t_wangsa", domain: "screen", title: "왕과 사는 남자", blurb: "2026년 첫 천만 영화. 약 1,690만 관객으로 한국 개봉작 역대 2위.", emoji: "👑", reach: "national", verb: "극장·OTT로 봤다", extra: "opinion", sourceId: "A01" },
      { kind: "trend", id: "t_chamgyo", domain: "screen", title: "넷플릭스 〈참교육〉", blurb: "6월 공개, 비영어 TV 1위. ‘통쾌하다’와 ‘불편하다’로 반응이 갈렸던 드라마.", emoji: "📺", reach: "national", verb: "봤다", extra: "opinion", sourceId: "A13" },
      { kind: "trend", id: "t_heukbaek", domain: "screen", title: "흑백요리사2 · 최강록 우승", blurb: "1월 최종회. ‘조림인간’ 최강록의 우승과 고백이 화제가 된 요리 서바이벌.", emoji: "🍳", reach: "national", verb: "챙겨 봤다", sourceId: "A17" },
      { kind: "trend", id: "t_chiikawa", domain: "screen", title: "극장판 치이카와: 인어 섬의 비밀", blurb: "9월 말 개봉, 300만 돌파로 올해 애니메이션 1위.", emoji: "🐹", reach: "generation", verb: "극장에서 봤다", extra: "timing", sourceId: "A06", fact: { stat: "9배", text: "번개장터 치이카와 키링 거래액 증가(1~10월). 피규어·인형도 4.6배.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_bts", domain: "music", title: "BTS 완전체 컴백 ‘ARIRANG’", blurb: "3월, 약 4년 만의 단체 앨범과 광화문 무료 공연, 월드투어.", emoji: "💜", reach: "national", verb: "앨범·공연을 챙겨 봤다", extra: "opinion", sourceId: "A20" },
      { kind: "trend", id: "t_lovattack", domain: "music", title: "리센느 ‘LOVE ATTACK’ 역주행", blurb: "2024년 곡이 7월 멜론 1위까지 역주행. ‘거제 야호’ 밈도 함께.", emoji: "💘", reach: "generation", verb: "끝까지 들어봤다", extra: "timing", sourceId: "A24", fact: { stat: "470만 개", text: "CU×리센느 콜라보 빵이 석 달 만에 팔린 개수. 포토카드 동봉으로 품절 대란.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_cortis", domain: "music", title: "CORTIS ‘REDRED’", blurb: "4월 발매. 틱톡 국내 인기 음원 1위, 쉬운 ‘팔랑귀 춤’ 챌린지.", emoji: "🔴", reach: "generation", verb: "들어봤다·춤춰 봤다", sourceId: "A23" },
      { kind: "trend", id: "t_hanroro", domain: "music", title: "한로로 ‘사랑하게 될 거야’", blurb: "인디 싱어송라이터의 곡이 유튜브 연간 인기곡에 진입.", emoji: "🌙", reach: "niche", verb: "플레이리스트에 넣었다", extra: "timing", sourceId: "A32" },
      { kind: "trend", id: "t_daiso", domain: "style", title: "다이소 뷰티 품절템 (본셉·PDRN 토너)", blurb: "5천 원 안팎 다이소 화장품이 줄줄이 품절 대란.", emoji: "💄", reach: "national", verb: "사 봤다", sourceId: "CAREET-2046", fact: { stat: "1,000만 개", text: "토니모리 다이소 브랜드 ‘본셉’ 누적 판매량. 올해 다이소 화장품 매출도 30% 늘었어요.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_fur", domain: "style", title: "퍼 재킷·퍼 베스트", blurb: "‘중년룩’ 상징이던 퍼가 짧은 재킷·베스트·퍼 부츠로 젊어졌다.", emoji: "🧥", reach: "generation", verb: "입어 봤다", extra: "opinion", sourceId: "CAREET-2046", fact: { stat: "+120%", text: "29CM 퍼 아우터 거래액이 1년 새 120% 늘었어요. 모피 카테고리만 보면 3.2배.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_lightpad", domain: "style", title: "스파오 경량패딩 ‘등골 프로텍터’", blurb: "10대 품절템. 비싼 ‘등골 브레이커’ 패딩 대신 부담 없는 경량패딩.", emoji: "🪶", reach: "generation", verb: "입어 봤다", sourceId: "CAREET-2046", fact: { stat: "+128%", text: "스파오 경량패딩 매출이 전년보다 128% 늘었어요. 무신사 경량패딩 판매량도 145%↑.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_pdrn", domain: "style", title: "PDRN·EGF 성분 스킨케어", blurb: "‘연어 주사’ 성분 PDRN이 토너·앰플로. 해외에서도 K뷰티 성분으로 바이럴.", emoji: "🧬", reach: "niche", verb: "써 봤다", extra: "opinion", sourceId: "CAREET-2046", fact: { stat: "5,000만 개", text: "메디큐브 PDRN 제품군 글로벌 누적 판매량. 상반기 다이소몰 전체 판매 1위도 PDRN 토너였어요.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_dujjonku", domain: "food", title: "두쫀쿠 (두바이 쫀득쿠키)", blurb: "1~2월 정점. 한 개 1만 원이 넘어도 오픈런, 편의점 버전까지.", emoji: "🍪", reach: "national", verb: "먹어 봤다", extra: "opinion", sourceId: "B01" },
      { kind: "trend", id: "t_bomdong", domain: "food", title: "봄동 비빔밥", blurb: "옛 예능 장면이 숏폼으로 돌며 봄 제철 메뉴로 역주행. 편의점 상품까지.", emoji: "🥬", reach: "national", verb: "먹어 봤다", sourceId: "B05" },
      { kind: "trend", id: "t_butterddeok", domain: "food", title: "상하이 버터떡", blurb: "2~3월. 겉바속쫀 버터 찹쌀떡, 성수동 완판 행렬.", emoji: "🧈", reach: "generation", verb: "먹어 봤다", extra: "timing", sourceId: "B02" },
      { kind: "trend", id: "t_yangzhi", domain: "food", title: "양쯔깐루", blurb: "망고·자몽·사고펄 홍콩식 디저트. 5월 말 정점, 컵빙수·음료로 번짐.", emoji: "🥭", reach: "generation", verb: "먹어 봤다", sourceId: "B03" },
      { kind: "trend", id: "t_minumsa", domain: "food", title: "GS25 민음사빵", blurb: "8월 출시, 세계문학 책갈피가 랜덤으로 든 출판사 협업 빵.", emoji: "📚", reach: "niche", verb: "사 먹어 봤다", sourceId: "B10", fact: { stat: "160만 개", text: "GS25 ‘일상문학’ 빵 누적 판매량(출시 두 달). 판매액으로는 50억 원.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_ddalkkak", domain: "net", title: "‘딸깍’", blurb: "클릭 한 번으로 쉽게 해낸다는 뜻. 올해 SNS 최다 언급 유행어.", emoji: "🖱️", reach: "national", verb: "직접 써 봤다", extra: "opinion", sourceId: "B33", fact: { stat: "1위", text: "올해 밈 언급량 1위(33.5만 건). 게임 용어였다가 AI 시대 ‘클릭 한 번이면 끝’의 뜻으로.", source: "언급량 집계: 인스타그램·유튜브·X·블로그·커뮤니티 합산 (퀘타아이, 캐릿 정리)", url: "https://www.careet.net/2017" }, origin: "e스포츠·게임 커뮤니티 → AI 열풍과 함께 SNS 전체로" },
      { kind: "trend", id: "t_neukgu", domain: "net", title: "늑구 (탈출한 늑대)", blurb: "4월 대전 오월드를 탈출한 늑대가 9일 만에 생포. 실시간 밈이 됐다.", emoji: "🐺", reach: "national", verb: "밈·영상을 찾아봤다", sourceId: "A64" },
      { kind: "trend", id: "t_nanrizabeth", domain: "net", title: "‘난리자베스’", blurb: "‘난리 났다’의 변형 감탄사. 좋든 나쁘든 놀랄 때.", emoji: "👸", reach: "generation", verb: "직접 써 봤다", sourceId: "B38" },
      { kind: "trend", id: "t_sixseven", domain: "net", title: "67 (식스세븐)", blurb: "손바닥을 위아래로 흔들며 ‘식스세븐!’ 해외 밈이 올해 국내 10대에게 확산.", emoji: "🙌", reach: "generation", verb: "따라 해 봤다", extra: "opinion", sourceId: "B40" },
      { kind: "trend", id: "t_wonyoung", domain: "net", title: "‘장원영’ ↔ ‘밤티’", blurb: "완벽하면 ‘장원영 말랑이’, 어딘가 촌스러우면 ‘밤티’. 올해의 미감 평가 단어.", emoji: "🌰", reach: "generation", verb: "직접 써 봤다", sourceId: "CAREET-2017", fact: { stat: "29.3만 건", text: "올해 ‘밤티’ 언급량(1~10월). 반대말 ‘장원영’은 17.1만 건으로 밤티가 더 많이 쓰였어요.", source: "언급량 집계: 인스타그램·유튜브·X·블로그·커뮤니티 합산 (퀘타아이, 캐릿 정리)", url: "https://www.careet.net/2017" }, origin: "‘밤티’는 게임 라인플레이 아바타, ‘장원영’은 인스타그램 다마고치 계정에서" },
      { kind: "trend", id: "t_neukkeu", domain: "net", title: "늙크크 · 영크크", blurb: "코르티스 노래에서 나온 ‘영크크’의 반대말. 2030이 스스로를 놀릴 때 쓴다.", emoji: "👵", reach: "generation", verb: "직접 써 봤다", sourceId: "CAREET-2017", fact: { stat: "7만 건", text: "‘늙크크’ 언급량(1~10월). 원조 ‘영크크’(3.5만 건)보다 두 배 많이 쓰였어요.", source: "언급량 집계: 인스타그램·유튜브·X·블로그·커뮤니티 합산 (퀘타아이, 캐릿 정리)", url: "https://www.careet.net/2017" }, origin: "코르티스 노래 → 인스타그램 릴스 댓글" },
      { kind: "trend", id: "t_pierrot", domain: "net", title: "삐에로 남친 · ‘삐출’ 연예인", blurb: "“삐에로 남친이랑 결혼해도 될까?” 고민글이 밈으로. 삐에로 출신 연예인 찾기까지.", emoji: "🤡", reach: "niche", verb: "댓글로 써 봤다", sourceId: "CAREET-2017", fact: { stat: "2.6만 건", text: "‘삐에로’ 밈 언급량(1~10월). 정통삐·사파삐 같은 응용어까지 나왔어요.", source: "언급량 집계: 인스타그램·유튜브·X·블로그·커뮤니티 합산 (퀘타아이, 캐릿 정리)", url: "https://www.careet.net/2017" }, origin: "온라인 커뮤니티 고민글 → X·인스타그램" },
      { kind: "trend", id: "t_yangeuiji", domain: "net", title: "‘자려고 누웠는데 양의지’", blurb: "아이오아이 ‘갑자기’를 야구팬이 개사한 영상이 퍼지며 노래까지 역주행.", emoji: "😴", reach: "generation", verb: "따라 불러 봤다", sourceId: "CAREET-2017", fact: { stat: "차트 1위", text: "야구 개사 영상 덕에 아이오아이 ‘갑자기’가 주요 음원 차트 1위까지 올랐어요.", source: "음원 차트 역주행: 캐릿 정리", url: "https://www.careet.net/2017" }, origin: "유튜브 ‘KBO PLAYLIST’ 개사 영상" },
      { kind: "trend", id: "t_forever", domain: "net", title: "‘나 왜 이 순간이 영원할 것 같지?’ 릴스", blurb: "〈스물다섯 스물하나〉 대사가 시험기간·월요일처럼 안 끝나는 순간 자막으로.", emoji: "♾️", reach: "niche", verb: "릴스로 올려 봤다", sourceId: "CAREET-2034", fact: { stat: "10월", text: "한 인스타 유저가 “시험기간이 영원할 것 같다”며 쓴 자막이 시작. ‘영원할 건가 보다…’로 받아치는 게 공식.", source: "유행 시점: 캐릿 정리", url: "https://www.careet.net/2034" }, origin: "인스타그램 릴스 (드라마 〈스물다섯 스물하나〉 대사)" },
      { kind: "trend", id: "t_worldcup", domain: "issue", title: "북중미 월드컵 · 평일 아침 응원", blurb: "6월, 한국은 조별리그 탈락. 평일 오전 경기에 ‘조조응원’ 거리응원.", emoji: "⚽", reach: "national", verb: "경기를 챙겨 봤다", sourceId: "A45" },
      { kind: "trend", id: "t_kbo", domain: "issue", title: "KBO 정규시즌 1,236만 관중", blurb: "3년 연속 최다 관중. 처음으로 8개 구단이 100만 관중.", emoji: "⚾", reach: "national", verb: "야구장에 직관 가 봤다", extra: "timing", sourceId: "A52", fact: { stat: "2.9배", text: "해외 이베이에서 팔린 KBO 굿즈 매출(상반기). 국내 2만 원 키링이 평균 47달러에 거래.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_jamsil", domain: "issue", title: "잠실야구장 44년 만의 고별", blurb: "10월 LG–KIA 준PO가 마지막 공식 경기. 12월 철거, 2032년 돔구장으로. (한국시리즈는 삼성이 12년 만에 우승)", emoji: "🏟️", reach: "generation", verb: "잠실에서 직관해 봤다", sourceId: "A54", fact: { stat: "44년", text: "1982년부터 쓰던 잠실야구장의 마지막 시즌. 10월 20일 준플레이오프 3차전이 고별 경기였어요.", source: "데일리안 보도 정리", url: "https://www.dailian.co.kr/news/view2/1700045" } },
      { kind: "trend", id: "t_gemini", domain: "issue", title: "제미나이 열풍", blurb: "구글 올해의 검색어 종합 1위가 된 AI.", emoji: "✨", reach: "national", verb: "직접 써 봤다", extra: "opinion", sourceId: "A57" },
      { kind: "trend", id: "t_vibecoding", domain: "issue", title: "바이브코딩", blurb: "말로 설명하면 AI가 앱을 만들어 준다. 비개발자들의 ‘딸깍 개발’.", emoji: "🤖", reach: "generation", verb: "직접 해 봤다", extra: "timing", sourceId: "A59" },
      { kind: "trend", id: "t_gta6", domain: "issue", title: "GTA6 출시", blurb: "11월, 13년 만의 신작. 출시 첫날 3,250만 장(발표 기준).", emoji: "🎮", reach: "generation", verb: "해 봤다", sourceId: "A69", fact: { stat: "약 5조 원", text: "출시 첫날 전 세계 판매액(37.9억 달러). 출시 전 예약 판매만 3,250만 장.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_hyrox", domain: "life", title: "하이록스 (HYROX)", blurb: "러닝과 근력 운동을 섞은 피트니스 레이스. ‘러닝 다음 운동’.", emoji: "🏋️", reach: "niche", verb: "해 봤다", extra: "timing", sourceId: "B54", fact: { stat: "1만 9천 명", text: "올해 하이록스 서울 대회 참가자. 2024년 첫 대회(1,100명)의 17배예요.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_runhike", domain: "life", title: "러닝·등산 붐 (러닝크루 · 눈 덮인 덕유산)", blurb: "러닝워치 차고 뛰고, 케이블카 타고 설산 인증샷. 4050 코스였던 산에 2030까지.", emoji: "⛰️", reach: "national", verb: "뛰거나 올라 봤다", sourceId: "CAREET-2046·2047", fact: { stat: "+52.6%", text: "최근 한 달 덕유산 검색량 증가율(작년 대비). 러닝워치 가민 매출도 전년 동기보다 12% 늘었어요.", source: "캐릿 · 이주의 유행템(2026.11.27)·매출 데이터(2026.12.03)", url: "https://www.careet.net/2047" } },
      { kind: "trend", id: "t_shanghai", domain: "life", title: "반차 쓰고 상하이 주말여행", blurb: "무비자 입국 이후 금요일 밤 출발 1박 3일 상하이가 급상승.", emoji: "🏙️", reach: "generation", verb: "다녀왔다", sourceId: "B56" },
      { kind: "trend", id: "t_wakppu", domain: "life", title: "왁뿌볼·말랑이", blurb: "겉은 왁스, 속은 말랑한 공을 깨뜨리는 촉감 장난감. 창신동 완구거리에 2030이 몰림.", emoji: "🫧", reach: "generation", verb: "사 봤다·만져 봤다", extra: "opinion", sourceId: "B53", fact: { stat: "+1,128%", text: "에이블리 ‘말랑이’ 거래액 증가율(6월, 전년 대비). 성수 말랑이 팝업은 일주일에 1만 개.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "trend", id: "t_sauna", domain: "life", title: "소셜 사우나·콜드플런지", blurb: "술자리 대신 사우나와 냉탕. ‘리커버리’ 웰니스 모임.", emoji: "🧖", reach: "niche", verb: "해 봤다", sourceId: "A72", fact: { stat: "16배", text: "29CM 사우나 용품 거래액이 작년 같은 기간의 16배. 목욕가방·소분 용기까지 팔렸어요.", source: "캐릿 · 올해 잘 나간 아이템 매출·판매량 데이터 (2026.12.03)", url: "https://www.careet.net/2046" } },
      { kind: "balance", id: "b_waiting", prompt: "SNS에서 난리 난 디저트 가게. 웨이팅 1시간이다.", options: [{ id: "go", label: "일단 줄 선다. 먹어 봐야 안다", emoji: "🏃", axis: { act: 1 } }, { id: "watch", label: "먹방 영상으로 맛을 상상한다", emoji: "📱", axis: { act: -1 } }] },
      { kind: "balance", id: "b_seat", prompt: "콘서트·경기 티켓팅 성공! 그런데 자리가 맨 끝이다.", options: [{ id: "live", label: "그래도 현장 공기가 최고", emoji: "🏟️", axis: { act: 1 } }, { id: "home", label: "솔직히 중계가 더 잘 보인다", emoji: "🛋️", axis: { act: -1 } }] },
      { kind: "balance", id: "b_hype", prompt: "다들 ‘인생작’이라는 화제작. 아직 안 봤다.", options: [{ id: "trust", label: "다들 좋다니까 분명 좋겠지", emoji: "🥰", axis: { vibe: 1 } }, { id: "verify", label: "직접 확인 전까진 판정 보류", emoji: "🧐", axis: { vibe: -1 } }] },
      { kind: "balance", id: "b_firstreact", prompt: "친구가 ‘이거 요즘 유행이래’라고 하면 첫 반응은?", options: [{ id: "show", label: "오 뭔데? 보여 줘", emoji: "👀", axis: { vibe: 1 } }, { id: "why", label: "그게… 왜?", emoji: "🤨", axis: { vibe: -1 } }] },
      { kind: "balance", id: "b_weekend", prompt: "주말 하루가 통째로 비었다.", options: [{ id: "course", label: "전시 보고, 신상 먹고, 영화까지 코스로", emoji: "🗺️", axis: { range: 1 } }, { id: "one", label: "좋아하는 한 가지에 하루를 몽땅", emoji: "🎯", axis: { range: -1 } }] },
      { kind: "balance", id: "b_feed", prompt: "내 추천 피드를 쭉 내려 보면…", options: [{ id: "mix", label: "온갖 장르가 뒤죽박죽", emoji: "🎨", axis: { range: 1 } }, { id: "mono", label: "한 장르로 꽉 차 있다", emoji: "🧱", axis: { range: -1 } }] },
      { kind: "balance", id: "b_song", prompt: "친구가 추천한 노래, 알고 보니 조회수 3천.", options: [{ id: "gem", label: "오히려 좋아. 나만 아는 명곡", emoji: "💎", axis: { path: -1 } }, { id: "crowd", label: "다 같이 아는 노래가 같이 부르기 좋지", emoji: "🎤", axis: { path: 1 } }] },
      { kind: "balance", id: "b_discover", prompt: "유행을 처음 알게 되는 타이밍은?", options: [{ id: "early", label: "남들보다 먼저 알 때가 많다", emoji: "🛰️", axis: { path: -1 } }, { id: "news", label: "단톡방·뉴스에 뜰 즈음 안다", emoji: "📰", axis: { path: 1 } }] },
      { kind: "pick", id: "p_time", prompt: "올해 내 시간이 가장 많이 사라진 곳은? (최대 2개)", max: 2, options: [{ id: "screen", label: "OTT·극장", emoji: "🎬", domain: "screen" }, { id: "music", label: "음악·공연", emoji: "🎧", domain: "music" }, { id: "style", label: "쇼핑·뷰티", emoji: "🛍️", domain: "style" }, { id: "food", label: "맛집·디저트", emoji: "🍰", domain: "food" }, { id: "net", label: "쇼츠·SNS", emoji: "📱", domain: "net" }, { id: "issue", label: "경기·게임·AI", emoji: "🎮", domain: "issue" }, { id: "life", label: "여행·운동·취미", emoji: "✈️", domain: "life" }] },
      { kind: "text", id: "x_tmi", prompt: "선택) 남들은 몰라도 나에겐 올해의 1위였던 것은?", placeholder: "예: 동네 붕어빵 아저씨의 복귀", maxLength: 40 }
    ]
  };

  // src/packs/culture-2026/scoring.json
  var scoring_default = {
    axes: [
      {
        id: "act",
        pos: { letter: "D", label: "직접파", desc: "아는 건 결국 해봐야 직성이 풀린다. 줄 서고, 사 보고, 가 본다." },
        neg: { letter: "W", label: "관전파", desc: "알고는 있다. 다만 구경하는 게 제일 재밌다. 리뷰와 쇼츠가 나의 체험관." },
        tieBreak: "neg"
      },
      {
        id: "vibe",
        pos: { letter: "Y", label: "호감파", desc: "일단 좋게 본다. 유행엔 다 이유가 있겠지. 처음 보는 것도 궁금하다." },
        neg: { letter: "Q", label: "검수파", desc: "납득돼야 좋아한다. 유행이라는 이유만으론 통과 도장을 찍지 않는다." },
        tieBreak: "pos"
      },
      {
        id: "range",
        pos: { letter: "O", label: "뷔페파", desc: "영화도 밈도 디저트도 조금씩. 관심 지도가 고르게 퍼져 있다." },
        neg: { letter: "M", label: "한우물파", desc: "관심 있는 한두 분야에 에너지를 몰빵한다. 나머지는 배경음악." },
        tieBreak: "pos"
      },
      {
        id: "path",
        pos: { letter: "L", label: "광장파", desc: "다 같이 아는 그거, 다 같이 즐기는 게 좋다. 천만 영화는 천만 명이랑 봐야 맛." },
        neg: { letter: "A", label: "골목파", desc: "남들 잘 모르는 쪽으로 자꾸 발이 간다. 유행 전부터 알던 게 꽤 있다." },
        tieBreak: "pos"
      }
    ],
    itemWeight: 0.65,
    prior: 2,
    borderline: 6,
    calibration: {
      act: { center: 0.45, spread: 0.35, fullAt: 10 },
      vibe: { center: 0.55, spread: 0.3, fullAt: 12 },
      range: { center: 0.54, spread: 0.18, fullAt: 8 },
      path: { center: 0.68, spread: 0.3, fullAt: 6 }
    }
  };

  // src/packs/culture-2026/types.json
  var types_default = {
    note: "16가지 문화생활 캐릭터. 코드 = [D직접|W관전][Y호감|Q검수][O뷔페|M한우물][L광장|A골목]. 우열 없음: 각 유형의 '강점'과 '귀여운 약점'을 같은 분량으로 쓴다.",
    types: {
      DYOL: {
        name: "도파민 선발대",
        symbol: "rocket",
        emoji: "🎢",
        color: "#F2542D",
        oneLiner: "유행 공지가 뜨면 이미 줄 서 있는 사람",
        detail: "올해 화제가 된 것들을 넓게 알고, 아는 걸 직접 해 보는 비율도 높아요. 처음 보는 것에도 일단 마음이 열려 있어서 친구들 사이에서 ‘이거 해봤어?’의 정답을 들고 있는 쪽이에요. 천만 영화, 오픈런 디저트, 국가대표 경기처럼 다 같이 즐기는 판을 좋아합니다.",
        behaviors: ["신메뉴 출시일을 캘린더에 적는다", "단톡방에 인증샷을 가장 먼저 올린다", "‘다음 주에 같이 가자’를 이번 주에 간다"],
        quirks: ["유행이 식을 때쯤 이미 다음 유행에 가 있음", "카드 명세서가 2026 연표", "쉬는 날도 일정이 3개"],
        shareCopy: "2026년, 저는 유행보다 한 발 먼저 도착했습니다 🎢"
      },
      DYOA: {
        name: "골목 탐험 시식단",
        symbol: "flashlight",
        emoji: "🔦",
        color: "#E8A317",
        oneLiner: "지도 앱에 저장한 가게가 아직 아무도 모르는 곳",
        detail: "관심 분야가 고르게 퍼져 있고, 직접 해 보는 걸 좋아하며, 새로운 것에 호의적이에요. 다만 발길은 자꾸 덜 알려진 쪽으로 향해요. 유명해지기 전부터 알던 것이 꽤 있고, 그걸 친구에게 소개하는 걸 즐깁니다.",
        behaviors: ["‘여기 아직 줄 안 서’라는 말을 자주 한다", "팝업은 첫날 아니면 마지막 날", "친구 생일 선물이 늘 처음 보는 브랜드"],
        quirks: ["내가 소개한 곳이 유명해지면 기쁘면서 서운함", "저장한 장소 900개", "‘그거 원래…’로 시작하는 문장 다수"],
        shareCopy: "남들이 알기 전에 먼저 먹어 봤습니다. 2026 골목 탐험 시식단 🔦"
      },
      DYML: {
        name: "현장 과몰입 응원단장",
        symbol: "megaphone",
        emoji: "📣",
        color: "#D7263D",
        oneLiner: "좋아하는 그 판에서는 목이 쉴 때까지",
        detail: "관심이 한두 분야에 뚜렷하게 모여 있고, 그 분야에서는 직접 가고 사고 해 보는 쪽이에요. 많은 사람이 함께 즐기는 대중적인 판을 좋아해서 직관, 단체 관람, 공연 현장이 잘 어울립니다. 다른 분야는 몰라도 내 분야만큼은 확실해요.",
        behaviors: ["응원 도구가 집에 따로 보관함이 있다", "시즌 일정이 생활 리듬을 정한다", "같이 가자고 하면 진짜 데려간다"],
        quirks: ["내 분야 얘기만 나오면 말 속도 1.5배", "다른 분야 화제엔 ‘그게 뭐야?’", "올해 사진첩 70%가 한 장소"],
        shareCopy: "올해도 제 자리는 현장 맨 앞줄이었습니다 📣"
      },
      DYMA: {
        name: "덕질 원정대장",
        symbol: "backpack",
        emoji: "🎒",
        color: "#7B2CBF",
        oneLiner: "좋아하는 게 생기면 지방이든 해외든 간다",
        detail: "한두 분야를 깊게 파고, 직접 경험하는 걸 중요하게 여기며, 마음이 가는 대상에겐 아낌없이 호감을 줘요. 대중적인 유행보다는 아는 사람만 아는 쪽에 더 끌리는 편. 열정의 방향이 뚜렷해서 같은 취향을 만나면 바로 친구가 됩니다.",
        behaviors: ["원정 일정에 맞춰 연차를 쓴다", "굿즈 보관 규칙이 있다", "모르는 사람과도 취향 하나로 대화가 된다"],
        quirks: ["‘입문용’ 추천 리스트를 늘 들고 다님", "대중 화제는 조용히 듣는 편", "통장 이름이 ‘원정’"],
        shareCopy: "2026년, 저는 제 취향을 위해 꽤 멀리 다녀왔습니다 🎒"
      },
      DQOL: {
        name: "유행 품질관리위원회",
        symbol: "stamp",
        emoji: "🧪",
        color: "#2B9348",
        oneLiner: "다 먹어 보고 냉정하게 별점을 매기는 사람",
        detail: "올해 화제가 된 것들을 고르게 알고, 직접 해 보는 비율도 높아요. 대신 해 본 뒤의 평가는 냉정한 편이에요. ‘유행이라서’가 아니라 ‘직접 해 보니까’로 판단합니다. 그래서 이 유형의 ‘괜찮더라’는 주변에서 꽤 믿음을 얻어요.",
        behaviors: ["줄 선 집에 가서 ‘음… 소스는 괜찮네’", "후기를 장단점으로 나눠 말한다", "재방문 여부로 진심을 표현한다"],
        quirks: ["칭찬이 짧을수록 진심", "인증샷 대신 평가표", "남들이 실망하기 전에 이미 실망해 봄"],
        shareCopy: "다 해봤고, 다 평가했습니다. 2026 유행 품질관리위원회 🧪"
      },
      DQOA: {
        name: "팝업 암행어사",
        symbol: "magnifier",
        emoji: "🕵️",
        color: "#0F7173",
        oneLiner: "조용히 가서 조용히 보고 조용히 판정한다",
        detail: "관심 분야가 넓고, 직접 가 보는 걸 좋아하지만, 판정 기준이 까다로워요. 대중적인 화제보다 덜 알려진 곳을 먼저 찾아가 보는 편이고, 그 결과를 아주 소수에게만 알려 줍니다. 이 유형의 추천 리스트는 짧지만 실패가 없어요.",
        behaviors: ["오픈 첫 주 평일 오후에 간다", "추천은 꼭 물어봐야 해 준다", "메모 앱에 ‘재방문’ 폴더가 있다"],
        quirks: ["유명해진 뒤엔 다시 안 감", "‘거기 괜찮아’가 최상급 칭찬", "남의 추천은 반만 믿음"],
        shareCopy: "올해도 조용히 다녀왔습니다. 판정은 비밀 🕵️"
      },
      DQML: {
        name: "선택적 과몰입 장인",
        symbol: "wrench",
        emoji: "🛠️",
        color: "#B5651D",
        oneLiner: "관심 없는 건 1도 모르고, 관심 있는 건 장비까지 산다",
        detail: "관심이 한두 분야에 몰려 있고, 그 분야에서는 직접 해 보는 걸 중요하게 여겨요. 대중적인 판을 좋아하지만 평가는 깐깐해서 ‘제대로 된 것’을 고르는 눈이 있어요. 넓게 알기보다 확실하게 아는 쪽을 택한 사람입니다.",
        behaviors: ["좋아하는 분야는 공식 기록까지 찾아본다", "장비·도구 비교표를 만든다", "입문자에게 진지하게 가르쳐 준다"],
        quirks: ["다른 분야 유행어는 2개월 늦게 알게 됨", "‘대충’이라는 단어를 못 견딤", "취미 예산과 생활 예산이 분리돼 있음"],
        shareCopy: "넓게는 몰라도 깊게는 압니다. 2026 선택적 과몰입 장인 🛠️"
      },
      DQMA: {
        name: "비밀 아지트 큐레이터",
        symbol: "key",
        emoji: "🗝️",
        color: "#3D405B",
        oneLiner: "내가 좋아하는 건 아무에게나 안 알려 준다",
        detail: "한두 분야에 깊게 빠져 있고, 직접 찾아가는 걸 좋아하며, 기준이 분명해요. 많이 알려진 것보다 아는 사람만 아는 쪽을 좋아하고, 그 안에서도 진짜 좋은 것만 골라 둡니다. 신뢰하는 사람에게만 열어 주는 취향의 아지트가 있어요.",
        behaviors: ["좋아하는 가게 이름을 SNS에 안 쓴다", "‘이건 너만 알아’를 진심으로 말한다", "같은 곳을 여러 번 간다"],
        quirks: ["아지트가 유명해지면 이사 감", "추천 기준표가 머릿속에 있음", "대중 화제는 정중하게 패스"],
        shareCopy: "제 아지트는 비밀입니다. 결과만 공개합니다 🗝️"
      },
      WYOL: {
        name: "2026 문화계 비공식 특파원",
        symbol: "microphone",
        emoji: "🎙️",
        color: "#3A86FF",
        oneLiner: "직접 안 가 봐도 현장 분위기를 다 알고 있다",
        detail: "올해 화제를 넓고 고르게 알고, 대체로 호의적으로 바라봐요. 직접 해 보는 것보다 지켜보는 쪽에서 더 재미를 느끼는 편이라, 쇼츠·기사·후기로 한 해의 흐름을 다 따라잡았어요. 모임에서 ‘그거 뭐였지?’에 대답하는 사람이 바로 이 유형.",
        behaviors: ["단톡방에 화제 링크를 가장 먼저 공유한다", "본 적 없는 영화의 결말을 안다", "유행어를 적절한 타이밍에 쓴다"],
        quirks: ["‘가 봤어?’ ‘아니, 근데 알아’", "알고리즘이 나보다 나를 잘 앎", "올해 연표를 외워서 말할 수 있음"],
        shareCopy: "현장엔 없었지만 다 알고 있습니다. 2026 비공식 특파원 🎙️"
      },
      WYOA: {
        name: "알고리즘 심해 다이버",
        symbol: "diver",
        emoji: "🤿",
        color: "#00A6A6",
        oneLiner: "피드를 끝까지 내려서 아무도 모르는 걸 건져 온다",
        detail: "여러 분야를 넓게 둘러보고, 새로운 것에 호의적이며, 대중적인 것보다 아는 사람만 아는 콘텐츠를 발견하는 데 재능이 있어요. 직접 가기보다는 화면 너머로 탐험하는 편. 이 유형이 보내 주는 링크는 늘 처음 보는 것이에요.",
        behaviors: ["새벽에 ‘이거 봐 봐’ 링크를 보낸다", "구독 채널의 절반이 구독자 1만 이하", "유행하기 전 영상에 댓글이 있다"],
        quirks: ["추천 알고리즘이 길을 잃을 정도로 다양함", "‘이게 왜 안 뜨지?’가 입버릇", "스크롤 손가락 근육 발달"],
        shareCopy: "피드 맨 아래에서 올해의 보물을 건졌습니다 🤿"
      },
      WYML: {
        name: "최애 정주행 모범생",
        symbol: "sofa",
        emoji: "🛋️",
        color: "#FF7AA2",
        oneLiner: "좋아하는 한 가지를 처음부터 끝까지, 성실하게",
        detail: "관심이 한두 분야에 모여 있고, 그 안에서 대중적으로 사랑받는 것들을 호의적으로 즐겨요. 직접 나서기보다 편안하게 보고 듣는 쪽이 잘 맞아요. 한번 좋아한 건 오래, 성실하게 좋아하는 꾸준함이 매력입니다.",
        behaviors: ["시즌 1부터 다시 보는 게 취미", "같은 노래를 하루 30번 듣는다", "주말 계획: 이불, 간식, 정주행"],
        quirks: ["스포일러에 매우 민감", "다른 분야 유행은 늦게 알지만 신경 안 씀", "최애 얘기하면 표정이 달라짐"],
        shareCopy: "올해도 제 최애를 성실하게 정주행했습니다 🛋️"
      },
      WYMA: {
        name: "숨은 명작 수집가",
        symbol: "cassette",
        emoji: "📼",
        color: "#9C6644",
        oneLiner: "‘이거 진짜 좋은데 아무도 몰라’ 컬렉션 보유",
        detail: "한두 분야에 깊게 빠져 있고, 마음에 드는 것에는 따뜻하게 호감을 줘요. 직접 나서기보다 찾아보고 모으는 쪽이고, 대중적인 히트보다 덜 알려진 작품을 발견하는 데 기쁨을 느껴요. 이 유형의 플레이리스트는 보물 상자입니다.",
        behaviors: ["플레이리스트 제목이 길고 시적이다", "역주행하는 곡을 이미 알고 있었다", "추천할 땐 이유를 세 줄로 써 준다"],
        quirks: ["내 최애가 유명해지면 뿌듯함 반 질투 반", "아카이브 폴더 정리가 취미", "‘숨듣명’ 리스트 보유"],
        shareCopy: "2026년의 숨은 명작, 제가 먼저 모아 뒀습니다 📼"
      },
      WQOL: {
        name: "트렌드 해설위원",
        symbol: "glasses",
        emoji: "🧐",
        color: "#1D3557",
        oneLiner: "왜 유행했는지까지 설명할 수 있는 사람",
        detail: "올해 화제를 넓게 알고 있지만, 무조건 좋아하진 않아요. 직접 해 보기보다 한 걸음 떨어져 지켜보며 ‘이게 왜 떴는지’를 분석하는 걸 즐겨요. 대중적인 흐름을 잘 읽어서 모임에서 정리와 해설을 맡는 경우가 많아요.",
        behaviors: ["‘이건 이래서 뜬 거야’로 대화를 정리한다", "유행의 시작점을 기억한다", "호불호 토론에서 양쪽 논리를 다 안다"],
        quirks: ["좋아한다는 말 대신 ‘흥미롭다’", "직접 해 보면 의외로 좋아함", "연말 결산 기사를 끝까지 읽음"],
        shareCopy: "2026년 유행, 해설은 제가 맡겠습니다 🧐"
      },
      WQOA: {
        name: "문화 인류학 현장관찰자",
        symbol: "binoculars",
        emoji: "🔭",
        color: "#6A4C93",
        oneLiner: "유행을 구경하는 사람들을 구경한다",
        detail: "여러 분야를 넓게 관찰하지만 평가는 신중하고, 대중적인 흐름보다 그 옆의 작은 흐름을 더 흥미롭게 봐요. 직접 참여하기보다 관찰하고 기록하는 쪽이 편해요. 이 유형의 한마디 관찰평은 자주 모임의 명언이 됩니다.",
        behaviors: ["오픈런 줄을 지나가며 사람들 표정을 본다", "밈의 원본을 찾아본다", "메모장에 ‘올해의 관찰’이 있다"],
        quirks: ["유행에 참여하지 않는데 제일 잘 앎", "감탄사가 ‘오…’ 하나", "남의 취향 얘기를 들으면 눈이 반짝임"],
        shareCopy: "올해도 인류를 관찰했습니다. 기록은 계속됩니다 🔭"
      },
      WQML: {
        name: "한 우물 평론가",
        symbol: "pen",
        emoji: "🖋️",
        color: "#264653",
        oneLiner: "내 분야에선 별점 반 개 차이도 설명할 수 있다",
        detail: "한두 분야에 관심이 깊고, 그 분야의 대중적인 작품들을 꼼꼼히 챙겨 보지만 평가는 냉정한 편이에요. 직접 나서기보다 보고 듣고 분석하는 쪽. 좋아하는 분야에서는 누구보다 정확한 추천을 해 줄 수 있어요.",
        behaviors: ["리뷰 앱 별점에 소수점을 쓴다", "같은 작품을 두 번 보고 평가를 수정한다", "추천해 달라면 질문부터 한다"],
        quirks: ["‘괜찮았어’가 극찬", "다른 분야 화제엔 정직하게 ‘몰라’", "엔딩 크레딧까지 다 봄"],
        shareCopy: "넓게는 몰라도, 제 분야 평점은 정확합니다 🖋️"
      },
      WQMA: {
        name: "인터넷 문화 독립국",
        symbol: "island",
        emoji: "🏝️",
        color: "#588157",
        oneLiner: "대세와 상관없이 나만의 문화 영토를 운영 중",
        detail: "관심이 뚜렷한 한두 분야에 모여 있고, 대중적인 흐름보다 자기만의 취향을 따라가요. 평가 기준이 확실하고, 직접 나서기보다 자기 공간에서 조용히 즐기는 걸 좋아해요. 유행에 휘둘리지 않는 단단함이 이 유형의 매력입니다.",
        behaviors: ["유행어를 들으면 검색은 해 본다(쓰진 않음)", "자기만의 연말 결산을 따로 한다", "취향 공동체가 작지만 단단하다"],
        quirks: ["천만 영화를 안 봐도 마음이 평화로움", "‘그게 유행이었어?’를 12월에 말함", "독립국 국민은 소수정예"],
        shareCopy: "2026년에도 저는 제 문화 영토를 지켰습니다 🏝️"
      }
    }
  };

  // src/packs/culture-2026/phrases.json
  var phrases_default = {
    version: 1,
    limits: {
      headline: 1,
      summary: 2,
      domain: 2,
      gap: 2,
      axis: 2,
      room: 2,
      item: 4
    },
    phrases: [
      {
        id: "h_lowdata",
        section: "headline",
        priority: 100,
        group: "headline",
        when: {
          m: "trendCount",
          op: "<",
          v: 10
        },
        text: "응답이 아직 적어서 이번 해석은 ‘예고편’ 버전이에요. 더 답하면 본편이 열려요."
      },
      {
        id: "h_allround",
        section: "headline",
        priority: 60,
        group: "headline",
        when: {
          all: [
            {
              m: "awareness",
              op: ">=",
              v: 0.7
            },
            {
              m: "experienceAll",
              op: ">=",
              v: 0.45
            }
          ]
        },
        text: "올해 화제의 {pct:awareness}를 알고, 그중 상당수를 직접 겪었어요. 2026년을 꽤 빽빽하게 살았네요."
      },
      {
        id: "h_knowall",
        section: "headline",
        priority: 55,
        group: "headline",
        when: {
          all: [
            {
              m: "awareness",
              op: ">=",
              v: 0.7
            },
            {
              m: "experienceAll",
              op: "<",
              v: 0.25
            }
          ]
        },
        text: "올해 화제의 {pct:awareness}를 알고 있지만 직접 해 본 건 {pct:experienceAll}. 2026년을 가장 넓은 시야로 관람한 사람이에요."
      },
      {
        id: "h_selective",
        section: "headline",
        priority: 50,
        group: "headline",
        when: {
          all: [
            {
              m: "domainSpread",
              op: ">=",
              v: 0.45
            }
          ]
        },
        text: "관심의 온도 차가 뚜렷해요. {label:topDomain}에서는 한여름, {label:lowDomain}에서는 한겨울."
      },
      {
        id: "h_quiet",
        section: "headline",
        priority: 45,
        group: "headline",
        when: {
          m: "awareness",
          op: "<",
          v: 0.35
        },
        text: "세상이 시끄러웠던 2026년, 당신은 꽤 고요한 자기만의 연도를 보냈어요. 이것도 하나의 문화생활 방식이에요."
      },
      {
        id: "h_curious",
        section: "headline",
        priority: 44,
        group: "headline",
        when: {
          all: [
            {
              m: "curiosityRate",
              op: ">=",
              v: 0.6
            },
            {
              m: "awareness",
              op: "<",
              v: 0.55
            }
          ]
        },
        text: "모르는 게 나와도 ‘궁금하다’를 고른 비율이 {pct:curiosityRate}. 2027년이 기대되는 사람이에요."
      },
      {
        id: "h_warm",
        section: "headline",
        priority: 40,
        group: "headline",
        when: {
          m: "likeRate",
          op: ">=",
          v: 0.6
        },
        text: "아는 것 중 {pct:likeRate}를 좋아한다고 답했어요. 올해 유행들이 당신을 만나서 꽤 행복했을 거예요."
      },
      {
        id: "h_strict",
        section: "headline",
        priority: 40,
        group: "headline",
        when: {
          all: [
            {
              m: "likeRate",
              op: "<=",
              v: 0.25
            },
            {
              m: "trendCount",
              op: ">=",
              v: 10
            }
          ]
        },
        text: "아는 것 중 좋아한다고 한 건 {pct:likeRate}. 당신의 ‘좋아요’는 올해도 귀한 몸이었어요."
      },
      {
        id: "h_default",
        section: "headline",
        priority: 1,
        group: "headline",
        when: {},
        text: "같은 2026년을 살았지만, 당신의 2026년은 이런 모양이었어요."
      },
      {
        id: "s_aw_hi",
        section: "summary",
        priority: 50,
        group: "s_aw",
        when: {
          m: "awareness",
          op: ">=",
          v: 0.75
        },
        text: "문화 레이더 수신율 {pct:awareness}. 단톡방에서 “그게 뭔데?”를 들을 일보다 할 일이 적은 사람이에요."
      },
      {
        id: "s_aw_mid",
        section: "summary",
        priority: 30,
        group: "s_aw",
        when: {
          all: [
            {
              m: "awareness",
              op: ">=",
              v: 0.45
            },
            {
              m: "awareness",
              op: "<",
              v: 0.75
            }
          ]
        },
        text: "문화 레이더 수신율 {pct:awareness}. 필요한 뉴스는 다 받고, 나머지는 적당히 흘려보내는 균형 감각."
      },
      {
        id: "s_aw_lo",
        section: "summary",
        priority: 30,
        group: "s_aw",
        when: {
          m: "awareness",
          op: "<",
          v: 0.45
        },
        text: "문화 레이더 수신율 {pct:awareness}. 유행의 소음을 꽤 잘 차단했어요. 그만큼 내 시간이 남았다는 뜻이기도 해요."
      },
      {
        id: "s_ex_hi",
        section: "summary",
        priority: 48,
        group: "s_ex",
        when: {
          m: "experience",
          op: ">=",
          v: 0.65
        },
        text: "아는 것 중 {pct:experience}를 직접 해 봤어요. ‘들어 봤다’에서 멈추지 않는 실행력."
      },
      {
        id: "s_ex_lo",
        section: "summary",
        priority: 46,
        group: "s_ex",
        when: {
          all: [
            {
              m: "experience",
              op: "<=",
              v: 0.2
            },
            {
              m: "awareness",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "아는 것 중 직접 해 본 건 {pct:experience}. 직접 뛰어들기보다 관람석에서 전체 판을 보는 쪽이에요."
      },
      {
        id: "s_cur_hi",
        section: "summary",
        priority: 44,
        group: "s_cur",
        when: {
          m: "curiosityRate",
          op: ">=",
          v: 0.65
        },
        text: "처음 본 항목 중 {pct:curiosityRate}에 ‘궁금하다’를 눌렀어요. 모르는 걸 기회로 보는 타입."
      },
      {
        id: "s_cur_lo",
        section: "summary",
        priority: 35,
        group: "s_cur",
        when: {
          all: [
            {
              m: "curiosityRate",
              op: "<=",
              v: 0.2
            },
            {
              m: "hl.skipped_mainstream",
              op: ">=",
              v: 3
            }
          ]
        },
        text: "모르는 건 모르는 대로 둬도 괜찮은 사람. 유행에 쫓기지 않는 평온함이 있어요."
      },
      {
        id: "s_early",
        section: "summary",
        priority: 47,
        group: "s_early",
        when: {
          m: "earlyRate",
          op: ">=",
          v: 0.5
        },
        text: "유행 시기를 물은 항목 중 {pct:earlyRate}는 ‘유행 전부터’ 알았다고 했어요. 조기 경보 시스템 보유."
      },
      {
        id: "s_why",
        section: "summary",
        priority: 42,
        group: "s_why",
        when: {
          m: "whyRate",
          op: ">=",
          v: 0.6
        },
        text: "‘왜 유행했는지 모르겠다’를 {pct:whyRate}의 확률로 골랐어요. 유행에도 설명 책임을 묻는 사람."
      },
      {
        id: "s_worthy",
        section: "summary",
        priority: 38,
        group: "s_why",
        when: {
          m: "whyRate",
          op: "<=",
          v: 0.15
        },
        text: "유행에 대한 의견을 물을 때마다 대체로 ‘유행할 만하다’고 답했어요. 세상의 흐름에 너그러운 편."
      },
      {
        id: "s_even",
        section: "summary",
        priority: 36,
        group: "s_shape",
        when: {
          m: "evenness",
          op: ">=",
          v: 0.97
        },
        text: "일곱 분야 관심도가 거의 고르게 퍼져 있어요. 문화 뷔페에서 접시를 골고루 채우는 사람."
      },
      {
        id: "s_spiky",
        section: "summary",
        priority: 36,
        group: "s_shape",
        when: {
          m: "evenness",
          op: "<=",
          v: 0.85
        },
        text: "관심 그래프가 뾰족한 산 모양이에요. 넓게 아는 대신 깊게 들어가는 쪽."
      },
      {
        id: "s_niche",
        section: "summary",
        priority: 41,
        group: "s_niche",
        when: {
          m: "nicheShare",
          op: ">=",
          v: 0.55
        },
        text: "좋아하거나 해 본 것 중 마니아·세대 한정 항목 비중이 {pct:nicheShare}. 취향 지도에 골목길이 많아요."
      },
      {
        id: "s_mainstream",
        section: "summary",
        priority: 34,
        group: "s_niche",
        when: {
          all: [
            {
              m: "nicheShare",
              op: "<=",
              v: 0.15
            },
            {
              m: "hl.loved",
              op: ">=",
              v: 2
            }
          ]
        },
        text: "좋아한 것들이 대부분 전국구 화제작이에요. 다 같이 아는 즐거움을 제대로 누린 한 해."
      },
      {
        id: "d_screen_hi",
        section: "domain",
        priority: 40,
        group: "dom_screen",
        when: {
          m: "dom.screen.eng",
          op: ">=",
          v: 0.62
        },
        text: "영화·OTT·예능 관심도 {pct:dom.screen.eng}. 올해 화제작 대화에서 스포일러를 조심해야 하는 쪽은 상대방이에요."
      },
      {
        id: "d_screen_doer",
        section: "domain",
        priority: 37,
        group: "dom_screen",
        when: {
          all: [
            {
              m: "dom.screen.exk",
              op: ">=",
              v: 0.75
            },
            {
              m: "dom.screen.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "영상 분야에서 아는 작품의 {pct:dom.screen.exk}를 실제로 봤어요. 시청 기록이 곧 2026 연표."
      },
      {
        id: "d_screen_gap",
        section: "domain",
        priority: 39,
        group: "dom_screen",
        when: {
          all: [
            {
              m: "dom.screen.aw",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.screen.ex",
              op: "<=",
              v: 0.2
            }
          ]
        },
        text: "화제작은 거의 다 아는데(인지 {pct:dom.screen.aw}) 실제로 본 건 {pct:dom.screen.ex}. 줄거리 요약 쇼츠의 VIP 고객이에요."
      },
      {
        id: "d_screen_lo",
        section: "domain",
        priority: 28,
        group: "dom_screen",
        when: {
          m: "dom.screen.aw",
          op: "<=",
          v: 0.2
        },
        text: "올해 영상 화제작과는 거리를 둔 편. 스포일러로부터 가장 안전한 사람이에요."
      },
      {
        id: "d_screen_cold",
        section: "domain",
        priority: 33,
        group: "dom_screen",
        when: {
          all: [
            {
              m: "dom.screen.pref",
              op: "<=",
              v: -0.35
            },
            {
              m: "dom.screen.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "영상 화제작은 꽤 알지만 마음이 쉽게 움직이진 않았어요. 별점이 짠 관객."
      },
      {
        id: "d_screen_pref",
        section: "domain",
        priority: 30,
        group: "dom_screen",
        when: {
          all: [
            {
              m: "dom.screen.pref",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.screen.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "영상 분야에서 아는 작품 대부분을 좋게 봤어요. 엔딩 크레딧에서 박수 치는 관객."
      },
      {
        id: "d_music_hi",
        section: "domain",
        priority: 40,
        group: "dom_music",
        when: {
          m: "dom.music.eng",
          op: ">=",
          v: 0.62
        },
        text: "음악·아이돌·공연 관심도 {pct:dom.music.eng}. 올해 플레이리스트가 곧 당신의 일기장."
      },
      {
        id: "d_music_doer",
        section: "domain",
        priority: 37,
        group: "dom_music",
        when: {
          all: [
            {
              m: "dom.music.exk",
              op: ">=",
              v: 0.75
            },
            {
              m: "dom.music.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "음악 분야에서 아는 것의 {pct:dom.music.exk}를 직접 듣고 챙겼어요. 귀가 바빴던 한 해."
      },
      {
        id: "d_music_gap",
        section: "domain",
        priority: 39,
        group: "dom_music",
        when: {
          all: [
            {
              m: "dom.music.aw",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.music.ex",
              op: "<=",
              v: 0.2
            }
          ]
        },
        text: "올해 노래들, 제목은 다 아는데(인지 {pct:dom.music.aw}) 끝까지 들어 본 건 {pct:dom.music.ex}. 후렴 8초 전문가예요."
      },
      {
        id: "d_music_lo",
        section: "domain",
        priority: 28,
        group: "dom_music",
        when: {
          m: "dom.music.aw",
          op: "<=",
          v: 0.2
        },
        text: "올해 음악 화제와는 조용한 거리두기. 아마 이어폰 속엔 오래된 단골곡이 돌고 있었을 거예요."
      },
      {
        id: "d_music_cold",
        section: "domain",
        priority: 33,
        group: "dom_music",
        when: {
          all: [
            {
              m: "dom.music.pref",
              op: "<=",
              v: -0.35
            },
            {
              m: "dom.music.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "음악 화제는 알지만 쉽게 꽂히진 않았어요. 귀 심사위원이 깐깐한 편."
      },
      {
        id: "d_music_pref",
        section: "domain",
        priority: 30,
        group: "dom_music",
        when: {
          all: [
            {
              m: "dom.music.pref",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.music.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "아는 노래 대부분이 마음에 들었다고 했어요. 어느 노래방에 데려가도 행복할 사람."
      },
      {
        id: "d_style_hi",
        section: "domain",
        priority: 40,
        group: "dom_style",
        when: {
          m: "dom.style.eng",
          op: ">=",
          v: 0.62
        },
        text: "패션·뷰티 관심도 {pct:dom.style.eng}. 올해 유행 아이템이 당신의 장바구니를 거쳐 갔어요."
      },
      {
        id: "d_style_doer",
        section: "domain",
        priority: 37,
        group: "dom_style",
        when: {
          all: [
            {
              m: "dom.style.exk",
              op: ">=",
              v: 0.75
            },
            {
              m: "dom.style.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "패션·뷰티에서 아는 아이템의 {pct:dom.style.exk}를 직접 써 보거나 입어 봤어요. 거울이 바빴던 한 해."
      },
      {
        id: "d_style_gap",
        section: "domain",
        priority: 39,
        group: "dom_style",
        when: {
          all: [
            {
              m: "dom.style.aw",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.style.ex",
              op: "<=",
              v: 0.2
            }
          ]
        },
        text: "스타일 유행은 꿰고 있는데(인지 {pct:dom.style.aw}) 실제로 들인 건 {pct:dom.style.ex}. 장바구니에만 사는 아이템이 꽤 있을 거예요."
      },
      {
        id: "d_style_lo",
        section: "domain",
        priority: 28,
        group: "dom_style",
        when: {
          m: "dom.style.aw",
          op: "<=",
          v: 0.2
        },
        text: "올해 패션·뷰티 유행은 당신을 비켜 갔어요. 유행 대신 내 스타일을 입은 사람."
      },
      {
        id: "d_style_cold",
        section: "domain",
        priority: 33,
        group: "dom_style",
        when: {
          all: [
            {
              m: "dom.style.pref",
              op: "<=",
              v: -0.35
            },
            {
              m: "dom.style.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "스타일 유행을 알지만 대부분 ‘내 스타일은 아님’. 옷장의 문지기가 엄격해요."
      },
      {
        id: "d_style_pref",
        section: "domain",
        priority: 30,
        group: "dom_style",
        when: {
          all: [
            {
              m: "dom.style.pref",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.style.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "스타일 유행 대부분에 호의적이에요. 새 아이템과의 첫 만남이 늘 설레는 사람."
      },
      {
        id: "d_food_hi",
        section: "domain",
        priority: 40,
        group: "dom_food",
        when: {
          m: "dom.food.eng",
          op: ">=",
          v: 0.62
        },
        text: "음식·디저트 관심도 {pct:dom.food.eng}. 올해 디저트 계보를 혀로 기억하는 사람이에요."
      },
      {
        id: "d_food_doer",
        section: "domain",
        priority: 37,
        group: "dom_food",
        when: {
          all: [
            {
              m: "dom.food.exk",
              op: ">=",
              v: 0.75
            },
            {
              m: "dom.food.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "음식 분야에서 아는 것의 {pct:dom.food.exk}를 실제로 먹어 봤어요. 위장이 곧 트렌드 아카이브."
      },
      {
        id: "d_food_gap",
        section: "domain",
        priority: 39,
        group: "dom_food",
        when: {
          all: [
            {
              m: "dom.food.aw",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.food.ex",
              op: "<=",
              v: 0.2
            }
          ]
        },
        text: "화제의 음식은 다 아는데(인지 {pct:dom.food.aw}) 먹어 본 건 {pct:dom.food.ex}. 먹방으로 배부른 타입."
      },
      {
        id: "d_food_lo",
        section: "domain",
        priority: 28,
        group: "dom_food",
        when: {
          m: "dom.food.aw",
          op: "<=",
          v: 0.2
        },
        text: "올해 디저트 유행 열차엔 탑승하지 않았어요. 늘 먹던 것이 늘 맛있는 사람."
      },
      {
        id: "d_food_cold",
        section: "domain",
        priority: 33,
        group: "dom_food",
        when: {
          all: [
            {
              m: "dom.food.pref",
              op: "<=",
              v: -0.35
            },
            {
              m: "dom.food.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "화제의 음식들을 알지만 입맛은 쉽게 설득되지 않았어요. 미식 심사위원 자격 보유."
      },
      {
        id: "d_food_pref",
        section: "domain",
        priority: 30,
        group: "dom_food",
        when: {
          all: [
            {
              m: "dom.food.pref",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.food.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "화제의 음식 대부분을 좋아한다고 했어요. 맛집 메이트로 최고의 동행."
      },
      {
        id: "d_net_hi",
        section: "domain",
        priority: 40,
        group: "dom_net",
        when: {
          m: "dom.net.eng",
          op: ">=",
          v: 0.62
        },
        text: "SNS·밈 관심도 {pct:dom.net.eng}. 유행어를 자막 없이 알아듣는 사람이에요."
      },
      {
        id: "d_net_doer",
        section: "domain",
        priority: 37,
        group: "dom_net",
        when: {
          all: [
            {
              m: "dom.net.exk",
              op: ">=",
              v: 0.75
            },
            {
              m: "dom.net.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "아는 밈·유행어의 {pct:dom.net.exk}를 직접 써 봤어요. 단톡방 공식 밈 공급원."
      },
      {
        id: "d_net_gap",
        section: "domain",
        priority: 39,
        group: "dom_net",
        when: {
          all: [
            {
              m: "dom.net.aw",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.net.ex",
              op: "<=",
              v: 0.2
            }
          ]
        },
        text: "밈은 다 알아보는데(인지 {pct:dom.net.aw}) 직접 쓴 건 {pct:dom.net.ex}. 알아듣지만 따라 하진 않는 품위."
      },
      {
        id: "d_net_lo",
        section: "domain",
        priority: 28,
        group: "dom_net",
        when: {
          m: "dom.net.aw",
          op: "<=",
          v: 0.2
        },
        text: "올해 밈과는 거리가 있었어요. 단톡방 유행어에 번역기가 필요했을지도. 그 대신 인터넷 피로도는 최저."
      },
      {
        id: "d_net_cold",
        section: "domain",
        priority: 33,
        group: "dom_net",
        when: {
          all: [
            {
              m: "dom.net.pref",
              op: "<=",
              v: -0.35
            },
            {
              m: "dom.net.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "밈은 알지만 웃음 버튼이 쉽게 눌리진 않았어요. 개그 심사가 엄격한 편."
      },
      {
        id: "d_net_pref",
        section: "domain",
        priority: 30,
        group: "dom_net",
        when: {
          all: [
            {
              m: "dom.net.pref",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.net.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "아는 밈 대부분이 재밌었다고 했어요. 웃음 장벽이 낮다는 건 큰 재능이에요."
      },
      {
        id: "d_issue_hi",
        section: "domain",
        priority: 40,
        group: "dom_issue",
        when: {
          m: "dom.issue.eng",
          op: ">=",
          v: 0.62
        },
        text: "스포츠·테크·이슈 관심도 {pct:dom.issue.eng}. 올해 뉴스 속보를 가장 먼저 받은 사람."
      },
      {
        id: "d_issue_doer",
        section: "domain",
        priority: 37,
        group: "dom_issue",
        when: {
          all: [
            {
              m: "dom.issue.exk",
              op: ">=",
              v: 0.75
            },
            {
              m: "dom.issue.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "스포츠·테크에서 아는 것의 {pct:dom.issue.exk}를 직접 보고 써 봤어요. 경기장과 신기술 체험관을 오간 한 해."
      },
      {
        id: "d_issue_gap",
        section: "domain",
        priority: 39,
        group: "dom_issue",
        when: {
          all: [
            {
              m: "dom.issue.aw",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.issue.ex",
              op: "<=",
              v: 0.2
            }
          ]
        },
        text: "스포츠·테크 이슈는 다 아는데(인지 {pct:dom.issue.aw}) 직접 참여한 건 {pct:dom.issue.ex}. 하이라이트 영상으로 시즌을 완주."
      },
      {
        id: "d_issue_lo",
        section: "domain",
        priority: 28,
        group: "dom_issue",
        when: {
          m: "dom.issue.aw",
          op: "<=",
          v: 0.2
        },
        text: "올해 스포츠·테크 소식과는 평화로운 거리. 경기 결과에 마음 졸일 일이 없었던 사람."
      },
      {
        id: "d_issue_cold",
        section: "domain",
        priority: 33,
        group: "dom_issue",
        when: {
          all: [
            {
              m: "dom.issue.pref",
              op: "<=",
              v: -0.35
            },
            {
              m: "dom.issue.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "이슈는 다 알지만 감흥은 크지 않았어요. 차분한 관전평 담당."
      },
      {
        id: "d_issue_pref",
        section: "domain",
        priority: 30,
        group: "dom_issue",
        when: {
          all: [
            {
              m: "dom.issue.pref",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.issue.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "스포츠·테크 화제 대부분에 호의적이에요. 같이 응원하면 즐거운 사람."
      },
      {
        id: "d_life_hi",
        section: "domain",
        priority: 40,
        group: "dom_life",
        when: {
          m: "dom.life.eng",
          op: ">=",
          v: 0.62
        },
        text: "여행·취미·라이프 관심도 {pct:dom.life.eng}. 올해 생활 반경이 넓었던 사람이에요."
      },
      {
        id: "d_life_doer",
        section: "domain",
        priority: 37,
        group: "dom_life",
        when: {
          all: [
            {
              m: "dom.life.exk",
              op: ">=",
              v: 0.75
            },
            {
              m: "dom.life.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "라이프 분야에서 아는 것의 {pct:dom.life.exk}를 직접 해 봤어요. 주말이 쉬지 않았던 한 해."
      },
      {
        id: "d_life_gap",
        section: "domain",
        priority: 39,
        group: "dom_life",
        when: {
          all: [
            {
              m: "dom.life.aw",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.life.ex",
              op: "<=",
              v: 0.2
            }
          ]
        },
        text: "요즘 취미·여행 트렌드는 아는데(인지 {pct:dom.life.aw}) 해 본 건 {pct:dom.life.ex}. ‘언젠가 해 볼 목록’이 풍성해요."
      },
      {
        id: "d_life_lo",
        section: "domain",
        priority: 28,
        group: "dom_life",
        when: {
          m: "dom.life.aw",
          op: "<=",
          v: 0.2
        },
        text: "새로운 취미·여행 유행보다는 익숙한 생활 리듬을 지킨 한 해. 루틴 수호자."
      },
      {
        id: "d_life_cold",
        section: "domain",
        priority: 33,
        group: "dom_life",
        when: {
          all: [
            {
              m: "dom.life.pref",
              op: "<=",
              v: -0.35
            },
            {
              m: "dom.life.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "라이프 트렌드는 알지만 대부분 ‘굳이?’. 생활 방식이 이미 완성형."
      },
      {
        id: "d_life_pref",
        section: "domain",
        priority: 30,
        group: "dom_life",
        when: {
          all: [
            {
              m: "dom.life.pref",
              op: ">=",
              v: 0.6
            },
            {
              m: "dom.life.aw",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "새로운 취미·여행 유행에 대부분 호의적. 같이 놀러 가면 리액션 담당."
      },
      {
        id: "g_music_food",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "music"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "food"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "노래 가사는 줄줄 외우는데 디저트 이름 앞에선 갑자기 외국어를 듣는 표정. 귀는 2026, 입맛은 클래식."
      },
      {
        id: "g_food_music",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "food"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "music"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "올해 디저트 계보는 줄줄 꿰는데 음원 차트는 미지의 세계. 혀는 최신판, 귀는 스테디셀러."
      },
      {
        id: "g_net_issue",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "net"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "issue"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "밈은 실시간으로 아는데 경기 결과는 다음 날 밈으로 알게 되는 타입."
      },
      {
        id: "g_issue_net",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "issue"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "net"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "경기 결과와 AI 뉴스는 빠삭한데 유행어는 한 박자 늦게 도착. 뉴스는 속보, 밈은 재방송."
      },
      {
        id: "g_screen_life",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "screen"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "life"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "화면 속 세상은 훤한데 화면 밖 유행(취미·여행)은 아직 탐험 전. 정주행이 곧 여행이에요."
      },
      {
        id: "g_life_screen",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "life"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "screen"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "주말마다 어딘가에서 뭔가를 하느라 화제작 볼 시간이 없었던 사람. 극장보다 현장."
      },
      {
        id: "g_style_issue",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "style"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "issue"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "올겨울 패딩 기장은 아는데 월드컵 스코어는 가물가물. 관심의 우선순위가 확실해요."
      },
      {
        id: "g_issue_style",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "issue"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "style"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "경기 일정은 외우는데 올겨울 유행 패딩은 처음 듣는 이야기. 유니폼이 곧 패션."
      },
      {
        id: "g_music_issue",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "music"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "issue"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "콘서트 일정은 알아도 경기 일정은 모르는 사람. 응원봉은 있어도 응원 도구는 없다."
      },
      {
        id: "g_net_life",
        section: "gap",
        priority: 45,
        group: "g_pair",
        when: {
          all: [
            {
              m: "awTopDomain",
              op: "==",
              v: "net"
            },
            {
              m: "awLowDomain",
              op: "==",
              v: "life"
            },
            {
              m: "awTopMinusLow",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "인터넷 속 세상은 전부 아는데 오프라인 취미 유행은 낯설어요. 활동 반경: 화면 전체."
      },
      {
        id: "g_generic",
        section: "gap",
        priority: 30,
        group: "g_pair",
        when: {
          m: "awTopMinusLow",
          op: ">=",
          v: 0.45
        },
        text: "{label:awTopDomain} 인지도는 높은데 {label:awLowDomain}은 거의 미지의 영역. 한 사람 안에 두 개의 시간대가 흐르고 있어요."
      },
      {
        id: "g_aw_ex",
        section: "gap",
        priority: 44,
        group: "g_awex",
        when: {
          m: "gapAwareTried",
          op: ">=",
          v: 0.45
        },
        text: "아는 것과 해 본 것 사이의 거리가 {pct:gapAwareTried}p. 지식은 풍부하고, 경험은 아껴 둔 상태예요."
      },
      {
        id: "g_aw_ex_small",
        section: "gap",
        priority: 32,
        group: "g_awex",
        when: {
          all: [
            {
              m: "gapAwareTried",
              op: "<=",
              v: 0.15
            },
            {
              m: "awareness",
              op: ">=",
              v: 0.4
            }
          ]
        },
        text: "아는 것과 해 본 것의 차이가 거의 없어요. 알게 되면 바로 해 보는, 정보와 행동이 일치하는 사람."
      },
      {
        id: "g_know_dislike",
        section: "gap",
        priority: 43,
        group: "g_pref",
        when: {
          m: "hl.known_disliked",
          op: ">=",
          v: 4
        },
        text: "잘 알면서도 ‘취향 아님’을 고른 항목이 {hl.known_disliked}개. 모르는 게 아니라 알고서 고른 거예요. 확고한 취향의 증거."
      },
      {
        id: "g_unknown_curious",
        section: "gap",
        priority: 40,
        group: "g_pref",
        when: {
          m: "hl.unknown_curious",
          op: ">=",
          v: 4
        },
        text: "처음 본 항목 {hl.unknown_curious}개에 ‘궁금하다’를 눌렀어요. 이 결과지를 덮고 검색창을 열 확률 높음."
      },
      {
        id: "g_known_not_tried",
        section: "gap",
        priority: 36,
        group: "g_pref",
        when: {
          m: "hl.known_not_tried",
          op: ">=",
          v: 5
        },
        text: "‘잘 안다’고 답했지만 해 보진 않은 항목이 {hl.known_not_tried}개. 직접 안 해 봐도 잘 아는 것, 그것도 능력이에요."
      },
      {
        id: "g_skip_main",
        section: "gap",
        priority: 35,
        group: "g_main",
        when: {
          m: "hl.skipped_mainstream",
          op: ">=",
          v: 5
        },
        text: "전국구 화제 중 {hl.skipped_mainstream}개를 조용히 스쳐 보냈어요. 대세에 휩쓸리지 않는 단단한 일정표."
      },
      {
        id: "g_early_many",
        section: "gap",
        priority: 41,
        group: "g_main",
        when: {
          m: "hl.early_adopter",
          op: ">=",
          v: 3
        },
        text: "유행 전부터 알았던 항목이 {hl.early_adopter}개. 친구들이 알게 됐을 때 당신은 이미 다음 걸 보고 있었어요."
      },
      {
        id: "a_act_pos",
        section: "axis",
        priority: 30,
        group: "ax_act",
        when: {
          m: "axis.act",
          op: ">=",
          v: 78
        },
        text: "D 직접파 지수 {axis.act}점. 알게 된 순간 이미 몸이 현관에 가 있어요."
      },
      {
        id: "a_act_neg",
        section: "axis",
        priority: 30,
        group: "ax_act",
        when: {
          m: "axis.act",
          op: "<=",
          v: 22
        },
        text: "W 관전파 지수가 꽤 높아요. 가장 좋은 자리는 늘 관람석이라는 걸 아는 사람."
      },
      {
        id: "a_act_border",
        section: "axis",
        priority: 35,
        group: "ax_act",
        when: {
          m: "axis.act.border",
          op: "==",
          v: 1
        },
        text: "직접파와 관전파 사이에서 정확히 반반. 기분 따라 줄도 서고 리뷰도 봐요."
      },
      {
        id: "a_vibe_pos",
        section: "axis",
        priority: 30,
        group: "ax_vibe",
        when: {
          m: "axis.vibe",
          op: ">=",
          v: 78
        },
        text: "Y 호감파 지수 {axis.vibe}점. 세상의 새로운 것들에게 기본 별점 4점을 주고 시작해요."
      },
      {
        id: "a_vibe_neg",
        section: "axis",
        priority: 30,
        group: "ax_vibe",
        when: {
          m: "axis.vibe",
          op: "<=",
          v: 22
        },
        text: "Q 검수파 성향이 뚜렷해요. 당신의 ‘좋다’는 검수 완료 도장이라 믿을 만해요."
      },
      {
        id: "a_vibe_border",
        section: "axis",
        priority: 35,
        group: "ax_vibe",
        when: {
          m: "axis.vibe.border",
          op: "==",
          v: 1
        },
        text: "호감과 검수의 경계선. 좋은 건 좋다고, 아닌 건 아니라고 그때그때 말해요."
      },
      {
        id: "a_range_pos",
        section: "axis",
        priority: 30,
        group: "ax_range",
        when: {
          m: "axis.range",
          op: ">=",
          v: 78
        },
        text: "O 뷔페파 지수 {axis.range}점. 관심 분야를 고르라면 “전부요”라고 답할 사람."
      },
      {
        id: "a_range_neg",
        section: "axis",
        priority: 30,
        group: "ax_range",
        when: {
          m: "axis.range",
          op: "<=",
          v: 22
        },
        text: "M 한우물파 성향이 뚜렷해요. 넓이보다 깊이, 관심의 우물이 깊어요."
      },
      {
        id: "a_range_border",
        section: "axis",
        priority: 35,
        group: "ax_range",
        when: {
          m: "axis.range.border",
          op: "==",
          v: 1
        },
        text: "뷔페와 한 우물 사이. 넓게 보다가도 꽂히면 깊게 들어가요."
      },
      {
        id: "a_path_pos",
        section: "axis",
        priority: 30,
        group: "ax_path",
        when: {
          m: "axis.path",
          op: ">=",
          v: 78
        },
        text: "L 광장파 지수 {axis.path}점. 다 같이 아는 그 맛, 다 같이 부르는 그 노래가 좋아요."
      },
      {
        id: "a_path_neg",
        section: "axis",
        priority: 30,
        group: "ax_path",
        when: {
          m: "axis.path",
          op: "<=",
          v: 22
        },
        text: "A 골목파 성향이 뚜렷해요. 남들 모르는 쪽으로 자꾸 발길이 향해요."
      },
      {
        id: "a_path_border",
        section: "axis",
        priority: 35,
        group: "ax_path",
        when: {
          m: "axis.path.border",
          op: "==",
          v: 1
        },
        text: "광장과 골목 사이. 대세도 즐기고 숨은 것도 찾아요."
      },
      {
        id: "a_combo_DQ",
        section: "axis",
        priority: 33,
        group: "ax_combo",
        when: {
          all: [
            {
              m: "axis.act",
              op: ">=",
              v: 65
            },
            {
              m: "axis.vibe",
              op: "<=",
              v: 35
            }
          ]
        },
        text: "직접 해 보고 냉정하게 판단하는 조합. 당신의 후기는 친구들 사이에서 공신력이 있어요."
      },
      {
        id: "a_combo_WY",
        section: "axis",
        priority: 33,
        group: "ax_combo",
        when: {
          all: [
            {
              m: "axis.act",
              op: "<=",
              v: 35
            },
            {
              m: "axis.vibe",
              op: ">=",
              v: 65
            }
          ]
        },
        text: "직접 안 해도 즐거운 조합. 남의 오픈런 영상에도 진심으로 기뻐해 줄 수 있는 사람."
      },
      {
        id: "a_combo_MA",
        section: "axis",
        priority: 32,
        group: "ax_combo",
        when: {
          all: [
            {
              m: "axis.range",
              op: "<=",
              v: 35
            },
            {
              m: "axis.path",
              op: "<=",
              v: 35
            }
          ]
        },
        text: "한 우물 + 골목길 조합. 당신의 취향은 지도에 잘 안 나오는 곳에 깊게 자리 잡고 있어요."
      },
      {
        id: "a_combo_OL",
        section: "axis",
        priority: 32,
        group: "ax_combo",
        when: {
          all: [
            {
              m: "axis.range",
              op: ">=",
              v: 65
            },
            {
              m: "axis.path",
              op: ">=",
              v: 65
            }
          ]
        },
        text: "넓게 + 다 같이 조합. 어떤 모임에서도 대화 주제가 떨어지지 않는 사람."
      },
      {
        id: "r_unique_type",
        section: "room",
        priority: 50,
        group: "r_type",
        when: {
          all: [
            {
              m: "room.sameType",
              op: "==",
              v: 1
            },
            {
              m: "room.n",
              op: ">=",
              v: 5
            }
          ]
        },
        text: "이 방에서 당신과 같은 유형은 당신 하나뿐이에요. 방 안의 유일한 종."
      },
      {
        id: "r_common_type",
        section: "room",
        priority: 45,
        group: "r_type",
        when: {
          all: [
            {
              m: "room.sameTypeShare",
              op: ">=",
              v: 0.3
            },
            {
              m: "room.n",
              op: ">=",
              v: 5
            }
          ]
        },
        text: "이 방의 {pct:room.sameTypeShare}가 당신과 같은 유형. 오늘 점심 메뉴 정할 때 다수결은 당신 편이에요."
      },
      {
        id: "r_rare_like",
        section: "room",
        priority: 48,
        group: "r_rare",
        when: {
          m: "room.rareLikes",
          op: ">=",
          v: 2
        },
        text: "이 방에서 혼자만 좋아한 항목이 {room.rareLikes}개. 방 안의 희귀 취향 보유자예요."
      },
      {
        id: "r_rare_like1",
        section: "room",
        priority: 40,
        group: "r_rare",
        when: {
          m: "room.rareLikes",
          op: "==",
          v: 1
        },
        text: "이 방에서 당신 혼자 좋아한 게 하나 있어요. 오늘 그 얘기를 꺼내 보면 의외의 동지를 만날지도."
      },
      {
        id: "r_aw_top",
        section: "room",
        priority: 44,
        group: "r_aw",
        when: {
          all: [
            {
              m: "room.awRankPct",
              op: "<=",
              v: 0.2
            },
            {
              m: "room.n",
              op: ">=",
              v: 5
            }
          ]
        },
        text: "이 방에서 문화 레이더 수신율 상위권. 오늘 대화의 각주 담당이에요."
      },
      {
        id: "r_aw_low",
        section: "room",
        priority: 38,
        group: "r_aw",
        when: {
          all: [
            {
              m: "room.awRankPct",
              op: ">=",
              v: 0.8
            },
            {
              m: "room.n",
              op: ">=",
              v: 5
            }
          ]
        },
        text: "이 방에서 유행 소음 차단율 상위권. 다른 사람들 얘기를 신선하게 들을 수 있는 특권이 있어요."
      },
      {
        id: "r_ex_top",
        section: "room",
        priority: 43,
        group: "r_ex",
        when: {
          all: [
            {
              m: "room.exRankPct",
              op: "<=",
              v: 0.2
            },
            {
              m: "room.n",
              op: ">=",
              v: 5
            }
          ]
        },
        text: "이 방에서 직접 경험률 상위권. 오늘 “그거 해 봤어?”의 대답은 대부분 당신이 갖고 있어요."
      },
      {
        id: "r_twin",
        section: "room",
        priority: 42,
        group: "r_twin",
        when: {
          m: "room.twinSim",
          op: ">=",
          v: 0.6
        },
        text: "이 방에 당신과 취향 결이 아주 비슷한 사람이 있어요(유사도 {pct:room.twinSim}). 방 결과에서 확인해 보세요."
      },
      {
        id: "r_far",
        section: "room",
        priority: 30,
        group: "r_twin",
        when: {
          all: [
            {
              m: "room.twinSim",
              op: "<",
              v: 0.3
            },
            {
              m: "room.n",
              op: ">=",
              v: 5
            }
          ]
        },
        text: "이 방에서 당신과 비슷한 사람을 찾기 어려워요. 같은 방, 다른 행성."
      },
      {
        id: "r_polar_side",
        section: "room",
        priority: 36,
        group: "r_polar",
        when: {
          m: "room.minoritySides",
          op: ">=",
          v: 2
        },
        text: "방에서 호불호가 갈린 항목들에서 소수파 쪽에 {room.minoritySides}번 섰어요. 오늘 토론의 키플레이어."
      }
    ],
    items: [
      {
        id: "i_kd",
        tag: "known_disliked",
        priority: 10,
        text: "{title}, 잘 알지만 취향은 아니라고 했어요. 모르는 게 아니라 알고서 거른 거예요."
      },
      {
        id: "i_uc",
        tag: "unknown_curious",
        priority: 10,
        text: "{title}은(는) 처음 봤지만 궁금하다고 했어요. 결과지 보고 바로 검색해 볼 것."
      },
      {
        id: "i_kn",
        tag: "known_not_tried",
        priority: 10,
        text: "{title}, 잘 안다고 했지만 직접 해 본 적은 없어요. 이론만으로 박사 학위."
      },
      {
        id: "i_ea",
        tag: "early_adopter",
        priority: 10,
        text: "{title}, 유행 전부터 알았다고 했어요. 이 방의 조기 경보 시스템."
      },
      {
        id: "i_ln",
        tag: "loved_niche",
        priority: 10,
        text: "{title}을(를) 좋아한다고 했어요. 아는 사람만 아는 걸 좋아하는 안목."
      },
      {
        id: "i_sm",
        tag: "skipped_mainstream",
        priority: 10,
        text: "전국구 화제였던 {title}을(를) 조용히 지나쳤어요. 대세보다 내 일정."
      },
      {
        id: "i_lv",
        tag: "loved",
        priority: 10,
        text: "{title}, 직접 해 보고 좋아했어요. 올해 당신의 확실한 행복 하나."
      },
      {
        id: "i_wt",
        tag: "why_trend",
        priority: 10,
        text: "{title}이(가) 왜 유행했는지 모르겠다고 했어요. 유행 품질 검수 기록 1건."
      },
      {
        id: "i_t_dujjonku_known_disliked",
        tag: "known_disliked",
        qid: "t_dujjonku",
        priority: 20,
        text: "두쫀쿠 대란을 잘 알면서도 취향이 아니라고 했어요. 1만 원짜리 쿠키 앞에서 지갑을 지킨 사람."
      },
      {
        id: "i_t_dujjonku_loved",
        tag: "loved",
        qid: "t_dujjonku",
        priority: 20,
        text: "두쫀쿠를 먹어 보고 좋아했어요. 2026년 1월의 오픈런 줄 어딘가에 당신이 있었을지도."
      },
      {
        id: "i_t_dujjonku_why_trend",
        tag: "why_trend",
        qid: "t_dujjonku",
        priority: 20,
        text: "두쫀쿠가 왜 유행했는지 모르겠다고 했어요. 쫀득함의 대가로는 너무 비쌌던 걸로."
      },
      {
        id: "i_t_wangsa_skipped_mainstream",
        tag: "skipped_mainstream",
        qid: "t_wangsa",
        priority: 20,
        text: "1,690만 명이 본 〈왕과 사는 남자〉를 안 봤어요. 대한민국 상위 소수 그룹 입성."
      },
      {
        id: "i_t_wangsa_known_not_tried",
        tag: "known_not_tried",
        qid: "t_wangsa",
        priority: 20,
        text: "〈왕과 사는 남자〉를 잘 알지만 아직 안 봤어요. 결말은 알아도 직접 보면 또 다를 거예요."
      },
      {
        id: "i_t_chamgyo_known_disliked",
        tag: "known_disliked",
        qid: "t_chamgyo",
        priority: 20,
        text: "〈참교육〉을 알지만 취향은 아니라고 했어요. 통쾌함보다 불편함이 먼저 보인 쪽."
      },
      {
        id: "i_t_chamgyo_loved",
        tag: "loved",
        qid: "t_chamgyo",
        priority: 20,
        text: "〈참교육〉을 보고 좋아했어요. 올해의 사이다 한 잔은 확실히 마신 사람."
      },
      {
        id: "i_t_bts_loved",
        tag: "loved",
        qid: "t_bts",
        priority: 20,
        text: "BTS 컴백을 챙겨 보고 좋아했어요. 3월의 광화문은 당신에게도 축제였어요."
      },
      {
        id: "i_t_lovattack_early_adopter",
        tag: "early_adopter",
        qid: "t_lovattack",
        priority: 20,
        text: "리센느 ‘LOVE ATTACK’을 역주행 전부터 알았다고 했어요. 진짜 원조 팬의 증거."
      },
      {
        id: "i_t_cortis_unknown_curious",
        tag: "unknown_curious",
        qid: "t_cortis",
        priority: 20,
        text: "CORTIS ‘REDRED’는 처음 봤지만 궁금하다고 했어요. 팔랑귀 춤 영상부터 추천."
      },
      {
        id: "i_t_hanroro_loved_niche",
        tag: "loved_niche",
        qid: "t_hanroro",
        priority: 20,
        text: "한로로를 좋아한다고 했어요. 플레이리스트 한쪽에 조용한 밤이 들어 있는 사람."
      },
      {
        id: "i_t_neukgu_loved",
        tag: "loved",
        qid: "t_neukgu",
        priority: 20,
        text: "늑구 영상을 찾아보고 좋아했어요. 4월의 9일은 당신에게도 손에 땀을 쥔 추격전."
      },
      {
        id: "i_t_ddalkkak_loved",
        tag: "loved",
        qid: "t_ddalkkak",
        priority: 20,
        text: "‘딸깍’을 직접 써 봤고 좋아했어요. 오늘 이 결과도 딸깍 한 번에 나왔어요."
      },
      {
        id: "i_t_sixseven_why_trend",
        tag: "why_trend",
        qid: "t_sixseven",
        priority: 20,
        text: "67(식스세븐)이 왜 유행했는지 모르겠다고 했어요. 괜찮아요, 그 질문은 전 세계 어른들이 함께 했어요."
      },
      {
        id: "i_t_gemini_loved",
        tag: "loved",
        qid: "t_gemini",
        priority: 20,
        text: "제미나이를 써 보고 좋아했어요. 올해 검색창보다 대화창을 더 많이 연 사람."
      },
      {
        id: "i_t_vibecoding_early_adopter",
        tag: "early_adopter",
        qid: "t_vibecoding",
        priority: 20,
        text: "바이브코딩을 유행 전부터 알았다고 했어요. ‘딸깍 개발’의 1세대."
      },
      {
        id: "i_t_kbo_loved",
        tag: "loved",
        qid: "t_kbo",
        priority: 20,
        text: "야구장에 직관 가서 좋아했어요. 1,236만 관중 중 한 명이 바로 당신."
      },
      {
        id: "i_t_worldcup_skipped_mainstream",
        tag: "skipped_mainstream",
        qid: "t_worldcup",
        priority: 20,
        text: "월드컵 평일 아침 응원을 조용히 지나쳤어요. 그 시간에 출근 루틴을 지킨 진정한 프로."
      },
      {
        id: "i_t_hyrox_loved_niche",
        tag: "loved_niche",
        qid: "t_hyrox",
        priority: 20,
        text: "하이록스를 좋아한다고 했어요. 러닝으로는 부족했던 체력의 소유자."
      },
      {
        id: "i_t_shanghai_loved",
        tag: "loved",
        qid: "t_shanghai",
        priority: 20,
        text: "반차 쓰고 상하이를 다녀와서 좋아했어요. 금요일 밤 출국 게이트의 주인공."
      },
      {
        id: "i_t_wakppu_why_trend",
        tag: "why_trend",
        qid: "t_wakppu",
        priority: 20,
        text: "왁뿌볼이 왜 유행했는지 모르겠다고 했어요. 깨지는 소리의 행복은 사람마다 다르니까요."
      },
      {
        id: "i_t_minumsa_loved_niche",
        tag: "loved_niche",
        qid: "t_minumsa",
        priority: 20,
        text: "민음사빵을 좋아한다고 했어요. 빵 사러 갔다가 세계문학 책갈피를 수집하게 된 사람."
      },
      {
        id: "i_t_pdrn_loved_niche",
        tag: "loved_niche",
        qid: "t_pdrn",
        priority: 20,
        text: "PDRN·EGF 스킨케어를 좋아한다고 했어요. 성분표부터 읽는 피부 연구원."
      },
      {
        id: "i_t_chiikawa_early_adopter",
        tag: "early_adopter",
        qid: "t_chiikawa",
        priority: 20,
        text: "극장판 치이카와가 뜨기 전부터 알았다고 했어요. 작고 귀여운 것의 조기 발견자."
      }
    ]
  };

  // src/packs/culture-2026/group.json
  var group_default = {
    limits: { summary: 3, distribution: 1, contrast: 3 },
    phrases: [
      { id: "g_small", section: "summary", priority: 100, group: "size", when: { m: "small", op: "==", v: 1 }, text: "아직 {n}명이라 통계라고 부르기엔 수줍은 규모예요. 3명 이상 모이면 본격 분석이 열려요." },
      { id: "g_dist_conc", section: "distribution", priority: 50, group: "dist", when: { m: "distribution", op: "==", v: "concentrated" }, text: "이 방의 {pct:topTypeShare}가 같은 유형이에요. 다양성보다 결속력의 방. 회식 메뉴 정하기가 아주 쉬울 거예요." },
      { id: "g_dist_clus", section: "distribution", priority: 45, group: "dist", when: { m: "distribution", op: "==", v: "clustered" }, text: "{n}명이 {distinct}개 유형에 모여 있어요. 몇 개의 뚜렷한 부족이 공존하는 방이에요." },
      { id: "g_dist_div", section: "distribution", priority: 40, group: "dist", when: { m: "distribution", op: "==", v: "diverse" }, text: "{n}명이 무려 {distinct}개 유형으로 흩어졌어요. 같은 방, 진짜로 다른 세계들." },
      { id: "g_dist_tiny", section: "distribution", priority: 30, group: "dist", when: { m: "distribution", op: "==", v: "tiny" }, text: "소수 정예의 방. 유형 분포보다 한 사람 한 사람의 표지가 더 중요해요." },
      { id: "g_aw_hi", section: "summary", priority: 40, group: "aw", when: { all: [{ m: "awAvg", op: ">=", v: 0.6 }, { m: "small", op: "==", v: 0 }] }, text: "평균 문화 레이더 수신율 {pct:awAvg}. 이 방에서 유행을 모르는 척하기는 거의 불가능해요." },
      { id: "g_aw_lo", section: "summary", priority: 38, group: "aw", when: { all: [{ m: "awAvg", op: "<", v: 0.4 }, { m: "small", op: "==", v: 0 }] }, text: "평균 문화 레이더 수신율 {pct:awAvg}. 세상이 시끄러워도 이 방은 자기 페이스를 지켰어요." },
      { id: "g_aw_mid", section: "summary", priority: 20, group: "aw", when: { m: "small", op: "==", v: 0 }, text: "평균 문화 레이더 수신율 {pct:awAvg}, 직접 경험률 {pct:exAvg}. 아는 것과 해 본 것 사이에 적당한 거리가 있는 방." },
      { id: "g_dom", section: "summary", priority: 35, group: "dom", when: { all: [{ m: "awTopDomain", op: "!=", v: "" }, { m: "small", op: "==", v: 0 }] }, text: "이 방이 가장 잘 아는 분야는 {label:awTopDomain}, 가장 낯선 분야는 {label:awLowDomain}." },
      { id: "g_ex_dom", section: "summary", priority: 30, group: "exdom", when: { all: [{ m: "exTopDomain", op: "!=", v: "" }, { m: "small", op: "==", v: 0 }] }, text: "직접 몸으로 겪은 건 {label:exTopDomain} 분야가 가장 많았어요." },
      { id: "g_polar", section: "contrast", priority: 50, group: "polar", when: { m: "polarTitle", op: "!=", v: "" }, text: "최대 격전지는 ‘{polarTitle}’. 오늘 점심 토론 주제로 추천해요." },
      { id: "g_gap", section: "contrast", priority: 45, group: "gap", when: { m: "gapTitle", op: "!=", v: "" }, text: "‘{gapTitle}’은(는) 다들 알지만 해 본 사람은 적어요. 인지율과 경험률 차이 {pct:gapPct}p." },
      { id: "g_loved", section: "contrast", priority: 40, group: "loved", when: { m: "lovedTitle", op: "!=", v: "" }, text: "의외의 대통합: 아는 사람 중 {pct:lovedPct}가 ‘{lovedTitle}’을(를) 좋아했어요." },
      { id: "g_rare", section: "contrast", priority: 35, group: "rare", when: { m: "rareCount", op: ">=", v: 2 }, text: "방 안에서 딱 한 명만 좋아한 ‘외로운 취향’이 {rareCount}개 발견됐어요(공개 동의자 기준)." }
    ],
    cities: [
      { when: { all: [{ m: "axis.act", op: ">=", v: 55 }, { m: "axis.path", op: ">=", v: 55 }] }, name: "24시간 축제 도시 ‘페스티벌시티’", desc: "광장마다 오픈런 줄이 있고, 시민 대부분이 이미 다녀왔어요. 이 도시의 교통 체증은 웨이팅 줄이에요." },
      { when: { all: [{ m: "axis.act", op: ">=", v: 55 }, { m: "axis.path", op: "<", v: 55 }] }, name: "골목 탐험 특구 ‘뒷골목시’", desc: "지도에 없는 가게가 지도에 있는 가게보다 많은 도시. 시민들이 서로의 아지트를 비밀리에 교환해요." },
      { when: { all: [{ m: "axis.act", op: "<", v: 55 }, { m: "axis.vibe", op: "<", v: 50 }] }, name: "평론가 자치구 ‘별점반개시’", desc: "모든 시민이 관람석에 앉아 냉정한 관전평을 남기는 도시. 칭찬 한 줄이 이 도시의 화폐예요." },
      { when: { all: [{ m: "axis.act", op: "<", v: 55 }, { m: "axis.range", op: ">=", v: 50 }] }, name: "알고리즘 항구 ‘스크롤포트’", desc: "세상의 모든 화제가 화면으로 입항하는 항구 도시. 시민들은 직접 가지 않아도 모든 걸 알고 있어요." },
      { when: {}, name: "취향 연방 ‘한우물 군도’", desc: "작은 섬마다 각자의 깊은 우물이 있는 군도. 섬끼리는 멀지만, 다리 하나만 놓으면 대화가 끝나지 않아요." }
    ]
  };

  // src/packs/index.ts
  var PACKS = {
    "culture-2026": {
      survey: survey_default,
      rules: scoring_default,
      types: types_default.types,
      phrases: phrases_default,
      group: group_default
    }
  };
  var ACTIVE_PACK = "culture-2026";
  function getPack(id2 = ACTIVE_PACK) {
    const p = PACKS[id2];
    if (!p) throw new Error(`알 수 없는 설문 팩: ${id2}`);
    return p;
  }

  // src/server/api.ts
  var API_VERSION = 1;
  var LIMITS = {
    maxMembersPerRoom: 500,
    maxRevisions: 10,
    maxBodyChars: 4e4,
    createPerMinute: 20,
    joinPerRoomPerMinute: 600,
    // 방 정원(500)이 이미 상한이라 넉넉히
    findPerMinute: 300,
    findFailPerMinute: 40,
    memberActionsPerMinute: 30
  };
  var ApiError = class extends Error {
    constructor(code2, message) {
      super(message);
      __publicField(this, "code");
      this.code = code2;
    }
  };
  var CODE_RE = /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{6}$/;
  var ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
  var TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;
  var COLOR_RE = /^#[0-9a-fA-F]{6}$/;
  var REVEAL = ["instant", "host", "deadline"];
  var RETENTION = [7, 30, 90];
  var bad = (m) => new ApiError("BAD_REQUEST", m);
  function str(v, max, name, required = true) {
    if (v === void 0 || v === null || v === "") {
      if (required) throw bad(`${name}을(를) 입력해 주세요.`);
      return "";
    }
    if (typeof v !== "string") throw bad(`${name} 형식이 올바르지 않아요.`);
    const t = v.replace(/[\u0000-\u001f\u007f<>]/g, "").trim();
    if (required && !t) throw bad(`${name}을(를) 입력해 주세요.`);
    return [...t].slice(0, max).join("");
  }
  function emoji(v, fallback) {
    if (typeof v !== "string") return fallback;
    const t = [...v.trim()].slice(0, 4).join("");
    return t && !/[A-Za-z0-9<>=+@"'`\\]/.test(t) ? t : fallback;
  }
  var code = (v) => {
    const c = typeof v === "string" ? v.trim().toUpperCase() : "";
    if (!CODE_RE.test(c)) throw bad("입장 코드는 6자리예요.");
    return c;
  };
  var id = (v) => {
    if (typeof v !== "string" || !ID_RE.test(v)) throw bad("잘못된 요청이에요.");
    return v;
  };
  var token = (v) => {
    if (typeof v !== "string" || !TOKEN_RE.test(v)) throw new ApiError("FORBIDDEN", "접속 정보가 없어요. 처음 들어왔던 브라우저나 개인 링크로 열어 주세요.");
    return v;
  };
  var bool = (v) => v === true;
  function isRevealed(room, now) {
    if (room.revealMode === "instant") return true;
    if (room.revealMode === "host") return room.revealed;
    return room.revealed || !!room.deadline && now >= Date.parse(room.deadline);
  }
  function lockedReasonFor(room, isHost, now) {
    if (isRevealed(room, now) || isHost) return null;
    if (room.revealMode === "host") return "방장이 결과 공개 버튼을 누르면 열려요.";
    return room.deadline ? `${new Date(room.deadline).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })}에 공개돼요.` : "마감 후 공개돼요.";
  }
  var pubRoom = (r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    color: r.color,
    emblem: r.emblem,
    deadline: r.deadline,
    revealMode: r.revealMode,
    revealed: r.revealed,
    retentionDays: r.retentionDays,
    packId: r.packId,
    packVersion: r.packVersion,
    createdAt: r.createdAt,
    expiresAt: r.expiresAt
  });
  var pubMember = (m, submitted) => ({
    id: m.id,
    roomId: m.roomId,
    nickname: m.nickname,
    avatar: m.avatar,
    isHost: m.isHost,
    status: submitted ? "submitted" : "joined",
    shareProfile: m.shareProfile,
    shareDetails: m.shareDetails,
    createdAt: m.createdAt
  });
  function rate(env, key, limit, windowSec = 60) {
    const slot = Math.floor(env.now() / 1e3 / windowSec);
    const k = `rl:${key}:${slot}`;
    const n = Number(env.cache.get(k) || 0);
    if (n >= limit) throw new ApiError("RATE_LIMITED", "요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.");
    env.cache.put(k, String(n + 1), windowSec + 5);
  }
  function rateCheck(env, key, limit, windowSec = 60) {
    const slot = Math.floor(env.now() / 1e3 / windowSec);
    if (Number(env.cache.get(`rl:${key}:${slot}`) || 0) >= limit) throw new ApiError("RATE_LIMITED", "입장 코드를 너무 많이 틀렸어요. 1분 뒤에 다시 해 주세요.");
  }
  function getVer(env, roomId) {
    let v = env.cache.get(`ver:${roomId}`);
    if (!v) {
      v = String(env.now());
      env.cache.put(`ver:${roomId}`, v, 21600);
    }
    return v;
  }
  function bumpVer(env, roomId) {
    env.cache.put(`ver:${roomId}`, String(Number(getVer(env, roomId)) + 1), 21600);
  }
  function loadRoom(env, c) {
    const ck = `room:${c}`;
    const hit = env.cache.get(ck);
    const room = hit ? JSON.parse(hit) : env.store.getRoomByCode(c);
    if (!room) throw new ApiError("NOT_FOUND", "방을 찾을 수 없어요. 코드를 다시 확인해 주세요.");
    if (!hit) env.cache.put(ck, JSON.stringify(room), 600);
    if (room.expiresAt <= new Date(env.now()).toISOString()) throw new ApiError("GONE", "보관 기간이 끝나 삭제된 방이에요.");
    return room;
  }
  function authMember(env, req) {
    const room = loadRoom(env, code(req.code));
    const mid = id(req.mid);
    const tok = token(req.tok);
    const me = env.store.getMember(mid);
    if (!me || me.roomId !== room.id || me.tokenHash !== env.sha256(tok)) throw new ApiError("FORBIDDEN", "이 방의 참가 정보가 맞지 않아요.");
    rate(env, `m:${me.id}`, LIMITS.memberActionsPerMinute);
    return { room, me };
  }
  function authHost(env, req) {
    const room = loadRoom(env, code(req.code));
    const htok = token(req.htok);
    if (room.hostTokenHash !== env.sha256(htok)) throw new ApiError("FORBIDDEN", "방장만 할 수 있어요.");
    return room;
  }
  function roomView(env, room, ver) {
    const ck = `view:${room.id}:${ver}`;
    const hit = env.cache.get(ck);
    if (hit) return JSON.parse(hit);
    const members = env.store.listMembers(room.id);
    const resp = new Set(env.store.listResponses(room.id).map((r) => r.memberId));
    const v = { members, submitted: members.filter((m) => resp.has(m.id)).map((m) => m.id) };
    const j = JSON.stringify(v);
    if (j.length < 95e3) env.cache.put(ck, j, 21600);
    return v;
  }
  function stats(env, room, ver, view) {
    const ck = `stats:${room.id}:${ver}`;
    const hit = env.cache.get(ck);
    if (hit) return JSON.parse(hit);
    const responses = env.store.listResponses(room.id);
    const sub = new Set(view.submitted);
    const fp = env.sha256(view.members.filter((m) => sub.has(m.id)).map((m) => {
      var _a, _b;
      return `${m.id}:${m.shareProfile ? 1 : 0}${m.shareDetails ? 1 : 0}:${(_b = (_a = responses.find((r) => r.memberId === m.id)) == null ? void 0 : _a.submissionId) != null ? _b : ""}`;
    }).sort().join("|"));
    const row = env.store.getStats(room.id);
    let json;
    if (row && row.fingerprint === fp) json = row.payloadJson;
    else {
      const pack = getPack(room.packId);
      const results = new Map(env.store.listResults(room.id).map((r) => [r.memberId, r]));
      const respBy = new Map(responses.map((r) => [r.memberId, r]));
      const gm = view.members.filter((m) => results.has(m.id) && respBy.has(m.id)).map((m) => ({
        id: m.id,
        nickname: m.nickname,
        avatar: m.avatar,
        shareProfile: m.shareProfile,
        shareDetails: m.shareDetails,
        answers: JSON.parse(respBy.get(m.id).answersJson),
        result: JSON.parse(results.get(m.id).resultJson)
      }));
      const payload = { group: null, ctx: {} };
      if (gm.length) {
        payload.group = toPublicGroup(pack.survey, gm, computeGroup(pack.survey, gm, pack.rules.axes.map((a) => a.id)));
        payload.ctx = roomContextAll(pack.survey, gm);
      }
      json = JSON.stringify(payload);
      try {
        env.withLock(() => env.store.putStats({ roomId: room.id, fingerprint: fp, payloadJson: json, updatedAt: new Date(env.now()).toISOString() }));
      } catch {
      }
    }
    if (json.length < 95e3) env.cache.put(ck, json, 21600);
    return JSON.parse(json);
  }
  function once(env, req, fn) {
    const rid = typeof req.rid === "string" && ID_RE.test(req.rid) ? req.rid : null;
    if (rid) {
      const hit = env.cache.get(`rid:${rid}`);
      if (hit) return JSON.parse(hit);
    }
    const out2 = fn();
    if (rid) env.cache.put(`rid:${rid}`, JSON.stringify(out2), 600);
    return out2;
  }
  var actions = {
    ping: (env) => ({ version: API_VERSION, time: new Date(env.now()).toISOString() }),
    createRoom: (env, req) => once(env, req, () => {
      var _a, _b;
      rate(env, "create", LIMITS.createPerMinute);
      const r = (_a = req.room) != null ? _a : {};
      const h = (_b = req.host) != null ? _b : {};
      if (!bool(req.consent)) throw bad("데이터 안내에 동의해 주세요.");
      const revealMode = REVEAL.includes(r.revealMode) ? r.revealMode : "host";
      const retentionDays = RETENTION.includes(Number(r.retentionDays)) ? Number(r.retentionDays) : 30;
      let deadline = null;
      if (typeof r.deadline === "string" && r.deadline) {
        const t = Date.parse(r.deadline);
        if (!Number.isFinite(t)) throw bad("마감 시간이 올바르지 않아요.");
        deadline = new Date(t).toISOString();
      }
      if (revealMode === "deadline" && !deadline) throw bad("마감 공개를 고르면 마감 시간을 정해 주세요.");
      const name = str(r.name, 30, "방 이름");
      const nickname = str(h.nickname, 12, "별명");
      const pack = getPack();
      const now = env.now();
      const hostToken = env.randomToken();
      const memberToken = env.randomToken();
      let c = env.randomCode();
      for (let i = 0; env.store.getRoomByCode(c) && i < 10; i++) c = env.randomCode();
      const room = {
        id: env.randomToken().slice(0, 22),
        code: c,
        name,
        color: typeof r.color === "string" && COLOR_RE.test(r.color) ? r.color : "#ff4a1c",
        emblem: emoji(r.emblem, "🎄"),
        deadline,
        revealMode,
        revealed: false,
        retentionDays,
        packId: pack.survey.id,
        packVersion: pack.survey.version,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + retentionDays * 864e5).toISOString(),
        hostTokenHash: env.sha256(hostToken)
      };
      const me = {
        id: env.randomToken().slice(0, 22),
        roomId: room.id,
        nickname,
        avatar: emoji(h.avatar, "🦊"),
        isHost: true,
        shareProfile: true,
        shareDetails: false,
        tokenHash: env.sha256(memberToken),
        createdAt: room.createdAt,
        updatedAt: room.createdAt
      };
      env.withLock(() => {
        env.store.insertRoom(room);
        env.store.insertMember(me);
      });
      return { room: pubRoom(room), member: pubMember(me, false), token: memberToken, hostToken };
    }),
    findRoom: (env, req) => {
      rateCheck(env, "findfail", LIMITS.findFailPerMinute);
      rate(env, "find", LIMITS.findPerMinute);
      const c = code(req.code);
      const room = env.store.getRoomByCode(c);
      if (!room || room.expiresAt <= new Date(env.now()).toISOString()) {
        rate(env, "findfail", LIMITS.findFailPerMinute + 1);
        return null;
      }
      return { id: room.id, code: room.code, name: room.name, color: room.color, emblem: room.emblem, deadline: room.deadline };
    },
    joinRoom: (env, req) => once(env, req, () => {
      const room = loadRoom(env, code(req.code));
      rate(env, `join:${room.id}`, LIMITS.joinPerRoomPerMinute);
      if (!bool(req.consent)) throw bad("데이터 안내에 동의해 주세요.");
      const nickname = str(req.nickname, 12, "별명");
      const avatar = emoji(req.avatar, "🐻");
      if (env.store.listMembers(room.id).filter((m) => !m.isHost).length >= LIMITS.maxMembersPerRoom) throw new ApiError("LIMIT", `이 방은 정원(${LIMITS.maxMembersPerRoom}명)이 찼어요.`);
      const tok = env.randomToken();
      const now = new Date(env.now()).toISOString();
      const me = {
        id: env.randomToken().slice(0, 22),
        roomId: room.id,
        nickname,
        avatar,
        isHost: false,
        shareProfile: req.shareProfile === void 0 ? true : bool(req.shareProfile),
        shareDetails: bool(req.shareDetails),
        tokenHash: env.sha256(tok),
        createdAt: now,
        updatedAt: now
      };
      env.withLock(() => {
        env.store.insertMember(me);
        bumpVer(env, room.id);
      });
      return { member: pubMember(me, false), token: tok };
    }),
    room: (env, req) => {
      var _a, _b;
      const { room, me } = authMember(env, req);
      const now = env.now();
      const ver = getVer(env, room.id);
      const view = roomView(env, room, ver);
      const sub = new Set(view.submitted);
      const members = view.members.some((m) => m.id === me.id) ? view.members : [...view.members, me];
      const open = isRevealed(room, now) || me.isHost;
      const s = open && sub.size ? stats(env, room, ver, view) : null;
      return {
        room: pubRoom(room),
        members: members.map((m) => pubMember(m, sub.has(m.id))),
        me: pubMember(me, sub.has(me.id)),
        group: (_a = s == null ? void 0 : s.group) != null ? _a : null,
        myRoomCtx: (_b = s == null ? void 0 : s.ctx[me.id]) != null ? _b : null,
        lockedReason: open ? null : lockedReasonFor(room, me.isHost, now)
      };
    },
    myAnswers: (env, req) => {
      const { me } = authMember(env, req);
      const r = env.store.getResponse(me.id);
      return r ? { answers: JSON.parse(r.answersJson), revision: r.revision } : null;
    },
    submit: (env, req) => {
      var _a;
      const { room, me } = authMember(env, req);
      if (typeof req.answers !== "object" || req.answers === null) throw bad("응답이 비어 있어요.");
      const sid = typeof req.submissionId === "string" && ID_RE.test(req.submissionId) ? req.submissionId : null;
      if (!sid) throw bad("잘못된 제출이에요.");
      const prev = env.store.getResponse(me.id);
      if (prev && prev.submissionId === sid) {
        const saved = env.store.getResult(me.id);
        if (saved) return { result: JSON.parse(saved.resultJson), revision: prev.revision, duplicate: true };
      }
      const revision = ((_a = prev == null ? void 0 : prev.revision) != null ? _a : 0) + 1;
      if (revision > LIMITS.maxRevisions) throw new ApiError("LIMIT", `수정은 ${LIMITS.maxRevisions - 1}번까지만 할 수 있어요.`);
      const pack = getPack(room.packId);
      const clean = sanitizeAnswers(pack.survey, req.answers);
      const result = scorePersonal(pack.survey, clean, pack.rules);
      const now = new Date(env.now()).toISOString();
      env.withLock(() => {
        env.store.putResponse({ memberId: me.id, roomId: room.id, answersJson: JSON.stringify(clean), submissionId: sid, revision, submittedAt: now });
        env.store.putResult({
          memberId: me.id,
          roomId: room.id,
          code: result.code,
          axisScores: Object.fromEntries(result.axes.map((a) => [a.id, a.score])),
          domainsJson: JSON.stringify(result.metrics.domains),
          resultJson: JSON.stringify(result),
          updatedAt: now
        });
        bumpVer(env, room.id);
      });
      return { result, revision, duplicate: false };
    },
    myResult: (env, req) => {
      const { me } = authMember(env, req);
      const r = env.store.getResult(me.id);
      return r ? JSON.parse(r.resultJson) : null;
    },
    publicResult: (env, req) => {
      const { room, me } = authMember(env, req);
      const target = env.store.getMember(id(req.target));
      if (!target || target.roomId !== room.id) return null;
      const mine = target.id === me.id;
      if (!mine && (!target.shareProfile || !isRevealed(room, env.now()))) return null;
      const r = env.store.getResult(target.id);
      if (!r) return null;
      const res = JSON.parse(r.resultJson);
      const resp = mine || target.shareDetails ? env.store.getResponse(target.id) : null;
      return { member: pubMember(target, true), result: { memberId: target.id, code: res.code, axes: res.axes }, answers: resp ? JSON.parse(resp.answersJson) : null };
    },
    consent: (env, req) => {
      const { room, me } = authMember(env, req);
      env.withLock(() => {
        env.store.updateMember(me.id, { shareProfile: bool(req.shareProfile), shareDetails: bool(req.shareDetails), updatedAt: new Date(env.now()).toISOString() });
        bumpVer(env, room.id);
      });
      return true;
    },
    reveal: (env, req) => {
      const room = authHost(env, req);
      env.withLock(() => env.store.updateRoom(room.id, { revealed: bool(req.revealed) }));
      env.cache.remove(`room:${room.code}`);
      return true;
    },
    removeMember: (env, req) => {
      const room = authHost(env, req);
      const target = env.store.getMember(id(req.target));
      if (!target || target.roomId !== room.id) return true;
      if (target.isHost) throw bad("방장은 내보낼 수 없어요. 방을 삭제해 주세요.");
      env.withLock(() => {
        env.store.deleteMember(target.id);
        bumpVer(env, room.id);
      });
      return true;
    },
    leave: (env, req) => {
      const { room, me } = authMember(env, req);
      if (me.isHost) throw bad("방장은 방 삭제로 데이터를 지울 수 있어요.");
      env.withLock(() => {
        env.store.deleteMember(me.id);
        bumpVer(env, room.id);
      });
      return true;
    },
    deleteRoom: (env, req) => {
      const room = authHost(env, req);
      env.withLock(() => env.store.deleteRoom(room.id));
      env.cache.remove(`room:${room.code}`);
      env.cache.remove(`ver:${room.id}`);
      return true;
    }
  };
  function handle(env, raw, log2) {
    var _a;
    let action = "?";
    try {
      if (typeof raw !== "string" || raw.length > LIMITS.maxBodyChars) throw bad("요청이 너무 커요.");
      let req;
      try {
        req = JSON.parse(raw);
      } catch {
        throw bad("요청 형식이 올바르지 않아요.");
      }
      if (!req || typeof req !== "object" || Array.isArray(req)) throw bad("요청 형식이 올바르지 않아요.");
      action = typeof req.action === "string" ? req.action : "?";
      const fn = Object.prototype.hasOwnProperty.call(actions, action) ? actions[action] : null;
      if (!fn) throw bad("알 수 없는 요청이에요.");
      return { ok: true, data: (_a = fn(env, req)) != null ? _a : null };
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError("SERVER", "서버에서 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.");
      log2 == null ? void 0 : log2(action, err.code);
      return { ok: false, error: { code: err.code, message: err.message } };
    }
  }
  function purgeExpired(env) {
    const ids = env.store.listExpiredRoomIds(new Date(env.now()).toISOString());
    if (ids.length) env.withLock(() => {
      for (const rid of ids) env.store.deleteRoom(rid);
    });
    return ids.length;
  }

  // gas-src/main.ts
  var AXES = getPack().rules.axes.map((a) => a.id);
  var SHEETS = {
    ROOMS: [
      { key: "id", t: "s" },
      { key: "code", t: "s" },
      { key: "name", t: "s" },
      { key: "color", t: "s" },
      { key: "emblem", t: "s" },
      { key: "deadline", t: "sn" },
      { key: "revealMode", t: "s" },
      { key: "revealed", t: "b" },
      { key: "retentionDays", t: "n" },
      { key: "packId", t: "s" },
      { key: "packVersion", t: "n" },
      { key: "createdAt", t: "s" },
      { key: "expiresAt", t: "s" },
      { key: "hostTokenHash", t: "s" }
    ],
    MEMBERS: [
      { key: "id", t: "s" },
      { key: "roomId", t: "s" },
      { key: "nickname", t: "s" },
      { key: "avatar", t: "s" },
      { key: "isHost", t: "b" },
      { key: "shareProfile", t: "b" },
      { key: "shareDetails", t: "b" },
      { key: "tokenHash", t: "s" },
      { key: "createdAt", t: "s" },
      { key: "updatedAt", t: "s" }
    ],
    RESPONSES: [
      { key: "memberId", t: "s" },
      { key: "roomId", t: "s" },
      { key: "submissionId", t: "s" },
      { key: "revision", t: "n" },
      { key: "submittedAt", t: "s" },
      { key: "answersJson", t: "s" }
    ],
    RESULTS: [
      { key: "memberId", t: "s" },
      { key: "roomId", t: "s" },
      { key: "code", t: "s" },
      ...AXES.map((a) => ({ key: "axis_" + a, t: "n" })),
      { key: "domainsJson", t: "s" },
      { key: "resultJson", t: "s" },
      { key: "updatedAt", t: "s" }
    ],
    ROOM_STATS: [
      { key: "roomId", t: "s" },
      { key: "fingerprint", t: "s" },
      { key: "updatedAt", t: "s" },
      { key: "parts", t: "n" },
      ...Array.from({ length: 12 }, (_, i) => ({ key: "chunk" + (i + 1), t: "s" }))
    ]
  };
  var CHUNK = 45e3;
  function safeCell(v) {
    return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
  }
  function enc(c, v) {
    if (c.t === "b") return v ? "1" : "0";
    if (c.t === "n") return Number(v) || 0;
    if (v === null || v === void 0) return "";
    return safeCell(String(v));
  }
  function dec(c, v) {
    if (c.t === "b") return String(v) === "1" || v === true;
    if (c.t === "n") return Number(v) || 0;
    if (c.t === "sn") return v === "" || v === null ? null : String(v);
    return v === null || v === void 0 ? "" : String(v);
  }
  var Table = class {
    constructor(ss, name) {
      __publicField(this, "name");
      __publicField(this, "cols");
      __publicField(this, "sheet");
      __publicField(this, "rows", null);
      this.name = name;
      this.cols = SHEETS[name];
      this.sheet = ss.getSheetByName(name);
      if (!this.sheet) throw new ApiError("SERVER", "시트가 준비되지 않았어요. setup 을 먼저 실행해 주세요.");
    }
    /** 일괄 읽기: 요청당 시트 하나를 한 번만 읽는다 */
    all() {
      if (!this.rows) {
        const n = this.sheet.getLastRow() - 1;
        this.rows = n > 0 ? this.sheet.getRange(2, 1, n, this.cols.length).getValues() : [];
      }
      return this.rows;
    }
    invalidate() {
      this.rows = null;
    }
    obj(r) {
      const o = {};
      this.cols.forEach((c, i) => o[c.key] = dec(c, r[i]));
      return o;
    }
    row(o) {
      return this.cols.map((c) => enc(c, o[c.key]));
    }
    find(key, val) {
      const k = this.cols.findIndex((c) => c.key === key);
      const rows = this.all();
      for (let i = 0; i < rows.length; i++) if (String(rows[i][k]) === val) return { i, o: this.obj(rows[i]) };
      return null;
    }
    /** 추가 저장 표(응답·결과)용: 가장 마지막 행 */
    findLast(key, val) {
      const k = this.cols.findIndex((c) => c.key === key);
      const rows = this.all();
      for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][k]) === val) return this.obj(rows[i]);
      return null;
    }
    /** roomId 로 거르고 memberId 별 최신 1행만 */
    latest(filterKey, val, byKey) {
      const m = /* @__PURE__ */ new Map();
      for (const o of this.filter(filterKey, val)) m.set(o[byKey], o);
      return [...m.values()];
    }
    filter(key, val) {
      const k = this.cols.findIndex((c) => c.key === key);
      return this.all().filter((r) => String(r[k]) === val).map((r) => this.obj(r));
    }
    /** 추가: appendRow 한 번 (시트를 먼저 읽지 않음 → 잠금 시간 최소) */
    insert(o) {
      const r = this.row(o);
      this.sheet.appendRow(r);
      if (this.rows) this.rows.push(r);
    }
    update(i, o) {
      const r = this.row(o);
      this.sheet.getRange(i + 2, 1, 1, r.length).setValues([r]);
      this.all()[i] = r;
    }
    /** 일괄 삭제: 남길 행만 한 번에 다시 쓴다 */
    removeWhere(key, vals) {
      const k = this.cols.findIndex((c) => c.key === key);
      const rows = this.all();
      const keep = rows.filter((r) => !vals.has(String(r[k])));
      if (keep.length === rows.length) return;
      if (rows.length) this.sheet.getRange(2, 1, rows.length, this.cols.length).clearContent();
      if (keep.length) this.sheet.getRange(2, 1, keep.length, this.cols.length).setValues(keep);
      this.rows = keep;
    }
  };
  var SheetStore = class {
    constructor(ss) {
      __publicField(this, "t");
      __publicField(this, "locked", false);
      this.t = Object.fromEntries(Object.keys(SHEETS).map((n) => [n, new Table(ss, n)]));
    }
    invalidate() {
      Object.values(this.t).forEach((x) => x.invalidate());
    }
    w() {
      if (!this.locked) throw new ApiError("SERVER", "잠금 없이 쓰기 시도");
    }
    getRoomByCode(code2) {
      var _a, _b;
      return (_b = (_a = this.t.ROOMS.find("code", code2)) == null ? void 0 : _a.o) != null ? _b : null;
    }
    getRoom(id2) {
      var _a, _b;
      return (_b = (_a = this.t.ROOMS.find("id", id2)) == null ? void 0 : _a.o) != null ? _b : null;
    }
    insertRoom(r) {
      this.w();
      this.t.ROOMS.insert(r);
    }
    updateRoom(id2, p) {
      this.w();
      const f = this.t.ROOMS.find("id", id2);
      if (f) this.t.ROOMS.update(f.i, { ...f.o, ...p });
    }
    listMembers(roomId) {
      return this.t.MEMBERS.filter("roomId", roomId);
    }
    getMember(id2) {
      var _a, _b;
      return (_b = (_a = this.t.MEMBERS.find("id", id2)) == null ? void 0 : _a.o) != null ? _b : null;
    }
    insertMember(m) {
      this.w();
      this.t.MEMBERS.insert(m);
    }
    updateMember(id2, p) {
      this.w();
      const f = this.t.MEMBERS.find("id", id2);
      if (f) this.t.MEMBERS.update(f.i, { ...f.o, ...p });
    }
    getResponse(memberId) {
      var _a;
      return (_a = this.t.RESPONSES.findLast("memberId", memberId)) != null ? _a : null;
    }
    listResponses(roomId) {
      return this.t.RESPONSES.latest("roomId", roomId, "memberId");
    }
    putResponse(r) {
      this.w();
      this.t.RESPONSES.insert(r);
    }
    toResult(o) {
      return { ...o, axisScores: Object.fromEntries(AXES.map((a) => [a, o["axis_" + a]])) };
    }
    getResult(memberId) {
      const o = this.t.RESULTS.findLast("memberId", memberId);
      return o ? this.toResult(o) : null;
    }
    listResults(roomId) {
      return this.t.RESULTS.latest("roomId", roomId, "memberId").map((o) => this.toResult(o));
    }
    putResult(r) {
      this.w();
      const o = { ...r };
      AXES.forEach((a) => o["axis_" + a] = r.axisScores[a]);
      this.t.RESULTS.insert(o);
    }
    getStats(roomId) {
      const f = this.t.ROOM_STATS.find("roomId", roomId);
      if (!f) return null;
      let json = "";
      for (let i = 1; i <= f.o.parts; i++) json += f.o["chunk" + i];
      return { roomId, fingerprint: f.o.fingerprint, updatedAt: f.o.updatedAt, payloadJson: json };
    }
    putStats(s) {
      this.w();
      const parts = Math.ceil(s.payloadJson.length / CHUNK);
      if (parts > 12) return;
      const o = { roomId: s.roomId, fingerprint: s.fingerprint, updatedAt: s.updatedAt, parts };
      for (let i = 0; i < 12; i++) o["chunk" + (i + 1)] = s.payloadJson.slice(i * CHUNK, (i + 1) * CHUNK);
      const f = this.t.ROOM_STATS.find("roomId", s.roomId);
      if (f) this.t.ROOM_STATS.update(f.i, o);
      else this.t.ROOM_STATS.insert(o);
    }
    deleteMember(id2) {
      this.w();
      const s = /* @__PURE__ */ new Set([id2]);
      this.t.MEMBERS.removeWhere("id", s);
      this.t.RESPONSES.removeWhere("memberId", s);
      this.t.RESULTS.removeWhere("memberId", s);
    }
    deleteRoom(id2) {
      this.w();
      const s = /* @__PURE__ */ new Set([id2]);
      this.t.ROOMS.removeWhere("id", s);
      for (const n of ["MEMBERS", "RESPONSES", "RESULTS", "ROOM_STATS"]) this.t[n].removeWhere("roomId", s);
    }
    listExpiredRoomIds(nowIso) {
      return this.t.ROOMS.all().map((r) => this.t.ROOMS.obj(r)).filter((r) => r.expiresAt <= nowIso).map((r) => r.id);
    }
  };
  var ALPHA = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
  var hex = (bytes) => bytes.map((b) => ((b + 256) % 256).toString(16).padStart(2, "0")).join("");
  function makeEnv() {
    const store = new SheetStore(SpreadsheetApp.getActiveSpreadsheet());
    const sc = CacheService.getScriptCache();
    const cache = {
      get: (k) => {
        try {
          return sc.get(k);
        } catch {
          return null;
        }
      },
      put: (k, v, ttl) => {
        try {
          sc.put(k, v, Math.min(21600, Math.max(1, ttl)));
        } catch {
        }
      },
      remove: (k) => {
        try {
          sc.remove(k);
        } catch {
        }
      }
    };
    return {
      store,
      cache,
      now: () => Date.now(),
      randomToken: () => (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""),
      randomCode: () => {
        const h = Utilities.getUuid().replace(/-/g, "");
        let s = "";
        for (let i = 0; i < 6; i++) s += ALPHA[parseInt(h.slice(i * 4, i * 4 + 4), 16) % ALPHA.length];
        return s;
      },
      sha256: (s) => hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)),
      withLock: (fn) => {
        if (store.locked) return fn();
        const lock = LockService.getScriptLock();
        if (!lock.tryLock(2e4)) throw new ApiError("BUSY", "지금 참가자가 몰려 있어요. 잠시 뒤 자동으로 다시 시도할게요.");
        store.locked = true;
        store.invalidate();
        try {
          const out2 = fn();
          SpreadsheetApp.flush();
          return out2;
        } finally {
          store.locked = false;
          lock.releaseLock();
        }
      }
    };
  }
  var out = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  var log = (action, code2) => console.warn(`[cdna] ${action} ${code2}`);
  function doGet() {
    return out({ ok: true, data: { service: "culture-dna", hint: "POST 로 요청하세요." } });
  }
  function doPost(e) {
    const raw = e && e.postData && typeof e.postData.contents === "string" ? e.postData.contents : "";
    let env;
    try {
      env = makeEnv();
    } catch (err) {
      log("init", "SERVER");
      return out({ ok: false, error: { code: "SERVER", message: err.message } });
    }
    return out(handle(env, raw, log));
  }
  function setup() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    for (const [name, cols] of Object.entries(SHEETS)) {
      let sh = ss.getSheetByName(name);
      if (!sh) sh = ss.insertSheet(name);
      if (sh.getMaxRows() < 6e3) sh.insertRowsAfter(sh.getMaxRows(), 6e3 - sh.getMaxRows());
      sh.getRange(1, 1, 1, cols.length).setValues([cols.map((c) => c.key)]).setFontWeight("bold");
      sh.setFrozenRows(1);
      sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat("@");
    }
    const def = ss.getSheetByName("시트1") || ss.getSheetByName("Sheet1");
    if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);
    if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === "purgeExpiredDaily")) {
      ScriptApp.newTrigger("purgeExpiredDaily").timeBased().everyDays(1).atHour(4).create();
    }
    return "준비 완료";
  }
  function purgeExpiredDaily() {
    return purgeExpired(makeEnv());
  }
  function adminDeleteRoom(code2) {
    const env = makeEnv();
    const room = env.store.getRoomByCode(String(code2).toUpperCase());
    if (!room) return "없는 방";
    env.withLock(() => env.store.deleteRoom(room.id));
    return "삭제됨";
  }
  return __toCommonJS(main_exports);
})();

function doGet(a) { return CDNA.doGet(a) }
function doPost(a) { return CDNA.doPost(a) }
function setup(a) { return CDNA.setup(a) }
function purgeExpiredDaily(a) { return CDNA.purgeExpiredDaily(a) }
function adminDeleteRoom(a) { return CDNA.adminDeleteRoom(a) }
