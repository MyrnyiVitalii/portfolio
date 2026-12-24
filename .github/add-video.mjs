// Кладёт ролик на сайт: media/<id>.mp4 (полный), media/<id>-preview.mp4 (лёгкий, со звуком), media/<id>.jpg и запись в data/videos.js.
// Запускает .github/workflows/add-video.yml. Данные присылает PostRunner: переменные JOB (номер поста) и PAYLOAD (JSON).
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Видео берём только у своей программы. */
const HOSTS = ["posting.posting-desk.workers.dev"];
/** GitHub не принимает файлы больше 100 МБ. */
const MAX = 95 * 1024 * 1024;

const stop = (why) => {
  console.log(`::error::${why}`);
  process.exit(1);
};
const job = process.env.JOB ?? "";
if (!/^[\w-]{3,60}$/.test(job)) stop("Bad job id");
const p = JSON.parse(process.env.PAYLOAD ?? "{}");
const text = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const video = { title: text(p.title, 100), format: text(p.format, 40), client: text(p.client, 80), role: text(p.role, 200), about: text(p.about, 600) };
for (const [k, v] of Object.entries(video)) if (!v) stop(`Empty field: ${k}`);
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id ?? "") || p.id.length > 60) stop("Bad video id");
if (!/^\d{4}-\d{2}-\d{2}$/.test(p.date ?? "")) stop("Bad date");
const cost = Number(p.cost);
if (!(cost >= 0 && cost < 100000)) stop("Bad cost");

const list = "data/videos.js";
let js = readFileSync(list, "utf8");
const known = new Function("window", `${js}; return window.VIDEOS;`)({});
// Программа повторила запрос: ролик уже на сайте.
if (known.some((v) => v.post === job)) {
  console.log("Already on the site");
  process.exit(0);
}
if (known.some((v) => v.id === p.id) || existsSync(`media/${p.id}.mp4`)) stop(`A video with the id ${p.id} is already on the site`);

const tmp = mkdtempSync(join(tmpdir(), "video-"));
async function download(url, name) {
  const u = new URL(url);
  if (u.protocol !== "https:" || !HOSTS.includes(u.hostname)) {
    if (process.env.LOCAL_TEST !== "1") stop("Unexpected file address");
  }
  const res = await fetch(u);
  if (!res.ok) stop(`The file did not download: ${res.status}`);
  const file = join(tmp, name);
  writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  return file;
}
const run = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 26 });
const ffmpeg = (...args) => run("ffmpeg", ["-v", "error", "-y", ...args]);
const probe = (file) => {
  const s = JSON.parse(run("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", file]));
  return { width: s.streams[0].width, height: s.streams[0].height, seconds: Number(s.format.duration) };
};

const source = await download(p.video, "source");
const out = `media/${p.id}.mp4`;
// Короткая сторона – до 1080 (полный) и 720 (лёгкий); меньшее видео не растягиваем.
const fit = (n) => `scale='if(lte(iw,ih),min(${n},iw),-2)':'if(lte(iw,ih),-2,min(${n},ih))':flags=lanczos,scale='trunc(iw/2)*2':'trunc(ih/2)*2',format=yuv420p`;
const encode = (from, to, size, crf, audio, ...more) =>
  ffmpeg("-i", from, "-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1", "-vf", fit(size), "-c:v", "libx264", "-preset", "slow", "-crf", String(crf), "-c:a", "aac", "-b:a", audio, "-movflags", "+faststart", ...more, to);
for (const crf of [23, 26, 29]) {
  encode(source, out, 1080, crf, "160k");
  if (statSync(out).size <= MAX) break;
}
if (statSync(out).size > MAX) stop("The video is too long for the site: over 95 MB even after compression");
encode(source, `media/${p.id}-preview.mp4`, 720, 28, "112k", "-r", "30");

const made = probe(out);
const cover = p.cover ? await download(p.cover, "cover") : null;
const at = Math.min(Math.max(Number(p.coverSecond) || 0, 0), Math.max(made.seconds - 0.2, 0));
// Своя картинка – в размер ролика, без полос: сайт кладёт обложку поверх видео.
if (cover) ffmpeg("-i", cover, "-frames:v", "1", "-vf", `scale=${made.width}:${made.height}:force_original_aspect_ratio=increase,crop=${made.width}:${made.height}`, "-q:v", "6", `media/${p.id}.jpg`);
else ffmpeg("-ss", String(at), "-i", out, "-frames:v", "1", "-q:v", "6", `media/${p.id}.jpg`);

const near = [[9, 16], [4, 5], [3, 4], [1, 1], [4, 3], [16, 9]].find(([w, h]) => Math.abs(w / h / (made.width / made.height) - 1) < 0.01);
const q = (s) => `'${JSON.stringify(s).slice(1, -1).replace(/\\"/g, '"').replace(/'/g, "\\'")}'`;
const entry = `  {
    id: ${q(p.id)},
    title: ${q(video.title)},
    format: ${q(video.format)},
    date: ${q(p.date)},
    seconds: ${Math.round(made.seconds)},
    ratio: [${(near ?? [made.width, made.height]).join(", ")}],
    cost: ${Math.round(cost * 100) / 100},
    client: ${q(video.client)},
    role: ${q(video.role)},
    about: ${q(video.about)},
    post: ${q(job)}
  },
`;
const start = "window.VIDEOS = [\n";
const nl = js.includes("\r\n") ? "\r\n" : "\n";
js = js.replace(/\r\n/g, "\n");
if (js.split(start).length !== 2) stop("data/videos.js has an unexpected look");
js = js.replace(start, () => start + entry);
// Файл обязан остаться рабочим, иначе сайт опустеет.
const after = new Function("window", `${js}; return window.VIDEOS;`)({});
if (after.length !== known.length + 1 || after[0].title !== video.title || after[0].about !== video.about) stop("data/videos.js would break");
writeFileSync(list, js.replace(/\n/g, nl));

// Номер ?v= – чтобы браузеры не показывали старый список.
const html = readFileSync("index.html", "utf8");
const v = Math.max(...[...html.matchAll(/\?v=(\d+)"/g)].map((m) => Number(m[1]))) + 1;
writeFileSync("index.html", html.replace(/\?v=\d+"/g, `?v=${v}"`));
console.log(`Added ${p.id}: ${made.width}x${made.height}, ${Math.round(made.seconds)} s, ${(statSync(out).size / 1048576).toFixed(1)} MB`);
