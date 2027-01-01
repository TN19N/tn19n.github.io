export interface ProductLink {
  label: string;
  url: string;
}

export const productLinks: Record<string, ProductLink[]> = {
  cash: [
    { label: "Website", url: "https://oracash.ma/" },
    {
      label: "Google Play",
      url: "https://play.google.com/store/apps/details?id=com.oracash",
    },
    {
      label: "App Store",
      url: "https://apps.apple.com/ma/app/ora-cash/id6670762251",
    },
  ],
  kooul: [
    { label: "Website", url: "https://kooul.ma/" },
    {
      label: "Google Play",
      url: "https://play.google.com/store/apps/details?id=com.ora.customer",
    },
    {
      label: "App Store",
      url: "https://apps.apple.com/ma/app/kooul-food-delivery/id6502602776",
    },
  ],
};

export interface HttpRoute {
  id: string;
  label: string;
  method: "GET" | "POST" | "DELETE";
  path: string;
  statusCode: number;
  statusText: string;
  tone: "ok" | "created" | "error" | "nocontent";
  handler: string;
  latency: string;
  trace: string;
  requestRaw: string;
  responseHeaders: string[];
  responseBody: string;
}

export const httpRoutes: HttpRoute[] = [
  {
    id: "root",
    label: "GET /",
    method: "GET",
    path: "/",
    statusCode: 200,
    statusText: "OK",
    tone: "ok",
    handler: "static file",
    latency: "0.8 ms",
    trace: "poll() -> recv() -> match server{} -> serve index.html -> send()",
    requestRaw: `GET / HTTP/1.1
Host: 127.0.0.1:8080
Connection: keep-alive
Accept: text/html,application/xhtml+xml`,
    responseHeaders: [
      "HTTP/1.1 200 OK",
      "Server: webserv/1.0 (C++)",
      "Content-Type: text/html; charset=utf-8",
      "Content-Length: 428",
      "Connection: keep-alive",
    ],
    responseBody: `<!doctype html>
<title>WebServ</title>
<h1>HTTP/1.1 from scratch in C++</h1>`,
  },
  {
    id: "upload",
    label: "POST /upload",
    method: "POST",
    path: "/upload",
    statusCode: 201,
    statusText: "Created",
    tone: "created",
    handler: "chunked upload",
    latency: "2.4 ms",
    trace: "poll() -> decode chunked body -> check client_max_body_size -> write()",
    requestRaw: `POST /upload HTTP/1.1
Host: 127.0.0.1:8080
Transfer-Encoding: chunked
Content-Type: text/plain

b
hello world
0`,
    responseHeaders: [
      "HTTP/1.1 201 Created",
      "Server: webserv/1.0 (C++)",
      "Location: /uploads/item_01.txt",
      "Content-Type: text/plain",
      "Connection: keep-alive",
    ],
    responseBody: `Stored 11 bytes (chunked transfer decoded).`,
  },
  {
    id: "cgi",
    label: "GET /cgi/hello.py",
    method: "GET",
    path: "/cgi/hello.py",
    statusCode: 200,
    statusText: "OK",
    tone: "ok",
    handler: "python CGI",
    latency: "14.1 ms",
    trace: "poll() -> pipe()/fork()/execve(python3) -> read stdout fd -> send()",
    requestRaw: `GET /cgi/hello.py?lang=cpp HTTP/1.1
Host: 127.0.0.1:8080
Accept: text/plain
Connection: keep-alive`,
    responseHeaders: [
      "HTTP/1.1 200 OK",
      "Server: webserv/1.0 (C++)",
      "X-CGI-Executor: python3",
      "Content-Type: text/plain; charset=utf-8",
      "Connection: keep-alive",
    ],
    responseBody: `CGI OK — QUERY_STRING="lang=cpp" (non-blocking fd)`,
  },
  {
    id: "missing",
    label: "GET /missing",
    method: "GET",
    path: "/missing",
    statusCode: 404,
    statusText: "Not Found",
    tone: "error",
    handler: "error_page 404",
    latency: "0.4 ms",
    trace: "poll() -> stat(/missing) ENOENT -> load configured error_page 404",
    requestRaw: `GET /missing HTTP/1.1
Host: 127.0.0.1:8080
Connection: keep-alive`,
    responseHeaders: [
      "HTTP/1.1 404 Not Found",
      "Server: webserv/1.0 (C++)",
      "Content-Type: text/html; charset=utf-8",
      "Connection: keep-alive",
    ],
    responseBody: `<h1>404 Not Found</h1>
<p>Served via custom config error_page block.</p>`,
  },
  {
    id: "delete",
    label: "DELETE /tmp/item",
    method: "DELETE",
    path: "/tmp/item",
    statusCode: 204,
    statusText: "No Content",
    tone: "nocontent",
    handler: "DELETE handler",
    latency: "0.6 ms",
    trace: "poll() -> verify allowed method [DELETE] -> unlink() -> send headers",
    requestRaw: `DELETE /tmp/item HTTP/1.1
Host: 127.0.0.1:8080
Connection: keep-alive`,
    responseHeaders: [
      "HTTP/1.1 204 No Content",
      "Server: webserv/1.0 (C++)",
      "Connection: keep-alive",
    ],
    responseBody: ``,
  },
];

export interface ArchiveRepo {
  name: string;
  language: string;
  category: string;
  description: string;
  url: string;
  year: string;
}

export const archiveRepos: ArchiveRepo[] = [
  {
    name: "subscriptions",
    language: "Rust",
    category: "Backend Exploration",
    description:
      "Newsletter backend API built while working through Zero to Production in Rust by Luca Palmieri.",
    url: "https://github.com/TN19N/subscriptions",
    year: "2025",
  },
  {
    name: "cub3d",
    language: "C",
    category: "Graphics / 42",
    description:
      "Wolfenstein 3D-inspired raycasting engine built from scratch in C with textured 3D walls.",
    url: "https://github.com/TN19N/cub3d",
    year: "2022",
  },
  {
    name: "ft_containers",
    language: "C++",
    category: "Data Structures / 42",
    description:
      "Re-implementation of standard C++ STL containers matching iterator, allocator, and complexity guarantees.",
    url: "https://github.com/TN19N/ft_containers",
    year: "2022",
  },
  {
    name: "minishell",
    language: "C",
    category: "UNIX Systems / 42",
    description:
      "Custom POSIX-inspired shell implementing pipes, redirections, environment variables, and signals.",
    url: "https://github.com/TN19N/minishell",
    year: "2022",
  },
];

export interface TimelineEntry {
  date: string;
  title: string;
  place: string;
  detail: string;
  highlight?: boolean;
}

export const competitiveProfile = {
  platform: "CodinGame",
  handle: "TN19N",
  url: "https://www.codingame.com/profile/a64f477a5805d66f7aaf70c98e1fbe604401084",
  badge: "Top 0.01% globally",
  rank: "#376",
  totalPlayers: "5.1M+",
  level: "34",
  achievements: "120",
  summary:
    "Competitive programming and bot-AI challenges across multiplayer arenas, optimization, contests, clash battles, and code golf.",
};

export const timeline: TimelineEntry[] = [
  {
    date: "Dec 2023 – Present",
    title: "Software Developer",
    place: "Ora Technologies · Casablanca",
    detail:
      "Solo-built ORA Cash Pro end-to-end across NestJS, Next.js & Flutter. Contributed to Ora Cash backend services, Kafka, payment gateways, and the Kooul mobile app.",
    highlight: true,
  },
  {
    date: "Independent",
    title: "Quran Everywhere",
    place: "5 platforms · 3,000+ downloads",
    detail:
      "Built and shipped an offline-first Flutter Quran reader across Web, App Store, Play Store, Microsoft Store, Snap Store, and AppGallery.",
  },
  {
    date: "Jan 2021 – Jan 2025",
    title: "Computer Science",
    place: "1337 Coding School (42 Network) · Ben Guerir",
    detail:
      "Peer-to-peer systems curriculum from C, C++ & UNIX internals (WebServ, minishell, cub3d) to Docker & real-time NestJS apps (ft_transcendence).",
  },
  {
    date: "2018 – 2020",
    title: "Baccalaureate in Mathematics",
    place: "Suleiman Al-Roudani High School",
    detail: "Analytical foundation in mathematics before entering 1337.",
  },
];
