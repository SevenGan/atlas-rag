import {
  ArrowUp,
  BookOpen,
  Bot,
  Check,
  ChevronRight,
  Database,
  FileText,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RotateCcw,
  Server,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  clearKnowledge,
  getHealth,
  getStats,
  loadDemo,
  streamChat,
  uploadFiles,
} from "./api";
import type { Message, Stats } from "./types";

const suggestions = [
  "What is the return and refund policy?",
  "How fast do priority support tickets get a response?",
  "Compare the Essential and Growth service plans.",
];

const starterMessage: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello, I’m Atlas. I answer questions from your approved business documents and show exactly where each answer came from.",
};

function App() {
  const [messages, setMessages] = useState<Message[]>([starterMessage]);
  const [question, setQuestion] = useState("");
  const [stats, setStats] = useState<Stats>({ documents: 0, chunks: 0, collection: "" });
  const [services, setServices] = useState({ chroma: false, ollama: false });
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState("");
  const [toast, setToast] = useState("");
  const [dragging, setDragging] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const refresh = async () => {
    const [nextStats, health] = await Promise.all([getStats(), getHealth()]);
    setStats(nextStats);
    setServices(health.services);
  };

  useEffect(() => {
    refresh().catch(() => setToast("Waiting for backend services..."));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleDemo = async () => {
    setBusy("demo");
    try {
      const result = await loadDemo();
      await refresh();
      setToast(`${result.files} demo documents indexed`);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setBusy("");
    }
  };

  const handleUpload = async () => {
    if (!files.length) return;
    setBusy("upload");
    try {
      const result = await uploadFiles(files);
      setFiles([]);
      await refresh();
      setToast(`${result.chunks} knowledge chunks created`);
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setBusy("");
    }
  };

  const handleClear = async () => {
    setBusy("clear");
    try {
      await clearKnowledge();
      await refresh();
      setMessages([starterMessage]);
      setToast("Knowledge base cleared");
    } catch (error) {
      setToast((error as Error).message);
    } finally {
      setBusy("");
    }
  };

  const ask = async (value: string) => {
    const clean = value.trim();
    if (clean.length < 3 || busy === "chat") return;
    const userMessage: Message = { id: crypto.randomUUID(), role: "user", content: clean };
    const answerId = crypto.randomUUID();
    setMessages((current) => [
      ...current,
      userMessage,
      { id: answerId, role: "assistant", content: "" },
    ]);
    setQuestion("");
    setBusy("chat");
    try {
      await streamChat(
        clean,
        (token) =>
          setMessages((current) =>
            current.map((message) =>
              message.id === answerId
                ? { ...message, content: message.content + token }
                : message,
            ),
          ),
        (sources) =>
          setMessages((current) =>
            current.map((message) =>
              message.id === answerId ? { ...message, sources } : message,
            ),
          ),
      );
    } catch (error) {
      setMessages((current) =>
        current.map((message) =>
          message.id === answerId ? { ...message, content: (error as Error).message } : message,
        ),
      );
    } finally {
      setBusy("");
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    ask(question);
  };

  const addFiles = (items: File[]) => {
    const supported = items.filter((file) => /\.(pdf|docx|md|txt)$/i.test(file.name));
    setFiles((current) => [...current, ...supported]);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Layers3 size={21} /></div>
          <div><strong>Atlas</strong><span>RAG</span></div>
        </div>

        <div className="workspace-label">Workspace</div>
        <nav>
          <button className="nav-item active"><Bot size={17} /> Knowledge assistant</button>
          <button className="nav-item"><BookOpen size={17} /> Source library <span>{stats.documents}</span></button>
        </nav>

        <div className="sidebar-spacer" />
        <div className="privacy-card">
          <LockKeyhole size={18} />
          <strong>Private by design</strong>
          <p>Documents and prompts stay inside your own infrastructure.</p>
        </div>
        <div className="profile">
          <div className="avatar">NB</div>
          <div><strong>Northstar Bikes</strong><span>Demo workspace</span></div>
          <ChevronRight size={16} />
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <span className="overline">PRIVATE BUSINESS INTELLIGENCE</span>
            <h1>Knowledge assistant</h1>
          </div>
          <div className="service-health">
            <span className={services.chroma && services.ollama ? "pulse online" : "pulse"} />
            {services.chroma && services.ollama ? "Systems ready" : "Services starting"}
          </div>
        </header>

        <section className="metrics-row">
          <div className="metric">
            <FileText size={18} />
            <div><strong>{stats.documents}</strong><span>Documents indexed</span></div>
          </div>
          <div className="metric">
            <Database size={18} />
            <div><strong>{stats.chunks}</strong><span>Knowledge chunks</span></div>
          </div>
          <div className="metric">
            <Server size={18} />
            <div><strong>Local</strong><span>Ollama inference</span></div>
          </div>
          <button className="demo-button" onClick={handleDemo} disabled={!!busy}>
            {busy === "demo" ? <LoaderCircle className="spin" size={17} /> : <Sparkles size={17} />}
            Load demo company
          </button>
        </section>

        <div className="content-grid">
          <section className="chat-card">
            <div className="chat-heading">
              <div><span className="atlas-orb"><Sparkles size={16} /></span><div><strong>Ask Atlas</strong><span>Grounded in approved sources</span></div></div>
              <span className="model-chip">Qwen3 · local</span>
            </div>
            <div className="messages">
              {messages.map((message) => (
                <div key={message.id} className={`message-row ${message.role}`}>
                  {message.role === "assistant" && <div className="bot-avatar"><Sparkles size={15} /></div>}
                  <div className="message-wrap">
                    <div className="bubble">
                      {message.content || <span className="thinking"><i /><i /><i /></span>}
                    </div>
                    {!!message.sources?.length && (
                      <div className="sources">
                        <div className="sources-title">Verified sources</div>
                        {message.sources.map((source) => (
                          <div className="source" key={`${message.id}-${source.id}`}>
                            <div className="source-icon"><FileText size={15} /></div>
                            <div>
                              <strong>[{source.id}] {source.filename}{source.page ? ` · page ${source.page}` : ""}</strong>
                              <p>{source.excerpt}</p>
                            </div>
                            <span>{Math.round(source.score * 100)}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <div className="suggestions">
              {suggestions.map((item) => <button key={item} onClick={() => ask(item)}>{item}</button>)}
            </div>
            <form className="composer" onSubmit={submit}>
              <textarea
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    ask(question);
                  }
                }}
                placeholder="Ask a question about your business..."
                rows={1}
              />
              <button disabled={question.trim().length < 3 || busy === "chat"} aria-label="Send">
                {busy === "chat" ? <LoaderCircle className="spin" size={20} /> : <ArrowUp size={20} />}
              </button>
            </form>
            <div className="answer-note"><Check size={12} /> Answers include traceable source evidence</div>
          </section>

          <aside className="library-card">
            <div className="library-heading">
              <div><span className="overline">KNOWLEDGE SOURCES</span><h2>Teach Atlas your business</h2></div>
              <button className="reset" onClick={handleClear} disabled={!!busy}><RotateCcw size={14} /> Reset</button>
            </div>
            <p>Upload internal policies, service guides, product catalogs, and SOPs.</p>
            <label
              className={`dropzone ${dragging ? "dragging" : ""}`}
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                addFiles(Array.from(event.dataTransfer.files));
              }}
            >
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.md,.txt"
                onChange={(event) => addFiles(Array.from(event.target.files ?? []))}
              />
              <span className="upload-mark"><UploadCloud size={23} /></span>
              <strong>Drop documents here</strong>
              <span>or click to browse files</span>
              <small>PDF, DOCX, Markdown, TXT · max 25 MB</small>
            </label>
            <div className="file-queue">
              {files.map((file, index) => (
                <div className="queued-file" key={`${file.name}-${index}`}>
                  <FileText size={16} />
                  <div><strong>{file.name}</strong><span>{Math.ceil(file.size / 1024)} KB</span></div>
                  <button onClick={() => setFiles(files.filter((_, item) => item !== index))}><X size={14} /></button>
                </div>
              ))}
            </div>
            <button className="index-button" onClick={handleUpload} disabled={!files.length || !!busy}>
              {busy === "upload" ? <LoaderCircle className="spin" size={18} /> : <Plus size={18} />}
              {busy === "upload" ? "Building vector index..." : "Add to knowledge base"}
            </button>
            <div className="pipeline">
              <span>INGESTION PIPELINE</span>
              <div><i className="done">1</i><b />Parse<i className="done">2</i><b />Chunk<i className="done">3</i><b />Embed<i>4</i></div>
              <p>LangChain <ChevronRight size={12} /> ChromaDB <ChevronRight size={12} /> Ollama</p>
            </div>
          </aside>
        </div>
      </main>
      {toast && <div className="toast"><Check size={16} />{toast}</div>}
    </div>
  );
}

export default App;

