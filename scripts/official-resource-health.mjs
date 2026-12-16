const boards = ["aqa.org.uk","ocr.org.uk","pearson.com","wjec.co.uk","eduqas.co.uk","ccea.org.uk","cambridgeinternational.org","cambridge.org","oxfordaqa.com","ibo.org","collegeboard.org","ncfe.org.uk","cityandguilds.com"];
export function officialCatalogueUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" || u.username || u.password || u.port || u.search) return null;
    const board = boards.find(b => u.hostname === b || u.hostname.endsWith("." + b));
    const aqaFiles = u.hostname === "cdn.sanity.io" && /^\/files\/p28bar15\/green\/[a-z0-9.-]+\.pdf$/i.test(u.pathname);
    if (!board && !aqaFiles) return null;
    u.hash = "";
    return { url:u.href, owner:board ?? "aqa.org.uk" };
  } catch {
    return null;
  }
}

const unavailable = new Set([404,410]);
const restricted = new Set([401,403,407,451]);
const redirect = new Set([301,302,303,307,308]);
function outcome(response, expectPDF, base) {
  const { status, type, location, retryAfter } = response;
  if (redirect.has(status)) {
    // Record only a safe, official, query-free destination. Never follow it.
    let redirectedTo;
    try { redirectedTo = officialCatalogueUrl(new URL(location || "",base).href)?.url; } catch {}
    return { status:"redirected", http:status, ...(location && redirectedTo ? {redirectedTo} : {}) };
  }
  if (status === 429) return {status:"rate-limited",http:status,...(retryAfter ? {retryAfter} : {})};
  if (restricted.has(status)) return {status:"restricted",http:status};
  if (status >= 500 || status === 408 || status === 425) return {status:"transient",http:status};
  if (status === 200 || status === 206)
    return {status:expectPDF && !/^application\/pdf(?:\s*;|$)/i.test(type) ? "inconclusive" : "reachable",http:status};
  return {status:"inconclusive",http:status};
}

export async function checkOfficialResource(target, request = fetch) {
  const approved = officialCatalogueUrl(target.url);
  if (!approved) return {status:"not-checked"};
  const expectPDF = target.expectPDF === true;
  async function read(method) {
    const response = await request(approved.url, { method, redirect:"manual", credentials:"omit", signal:AbortSignal.timeout(4500),
      headers:method === "GET" ? {Range:"bytes=0-0","Accept":"application/pdf, text/html;q=0.8"} : {Accept:"application/pdf, text/html;q=0.8"} });
    const value = {status:response.status,type:response.headers.get("content-type") ?? "",location:response.headers.get("location"),retryAfter:response.headers.get("retry-after")};
    if (response.body) void response.body.cancel().catch(() => {});
    return value;
  }
  let head;
  try {
    head = await read("HEAD");
    if (!unavailable.has(head.status) && head.status !== 405 && head.status !== 501)
      return outcome(head,expectPDF,approved.url);
    const get = await read("GET");
    if (unavailable.has(head.status) && head.status === get.status)
      return {status:"confirmed-dead",http:get.status,headHttp:head.status};
    return {...outcome(get,expectPDF,approved.url),headHttp:head.status};
  } catch {
    return {status:"transient",...(head ? {headHttp:head.status} : {})};
  }
}

export async function checkSmallBatch(targets, request = fetch, wait = ms => new Promise(resolve => setTimeout(resolve,ms))) {
  const paused = new Set();
  const results = [];
  for (const target of targets.slice(0,12)) {
    const approved = officialCatalogueUrl(target.url);
    if (!approved || paused.has(approved.owner)) {
      results.push({...target,status:"not-checked",reason:approved ? "Publisher throttled or unavailable earlier in this batch" : "Outside approved public sources"});
      continue;
    }
    if (results.length) await wait(1250);
    const result = await checkOfficialResource(target,request);
    results.push({...target,...result});
    if (result.status === "rate-limited" || (result.status === "transient" && result.http === 503)) paused.add(approved.owner);
  }
  return results;
}
