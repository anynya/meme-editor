import { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import clsx from "clsx";
import { useMemeStore, StickerLayer, TextLayer } from "./store/useMemeStore";

const AI_ENDPOINT = "https://image.pollinations.ai/prompt";

const STICKER_PRESETS: Array<Omit<StickerLayer, "id" | "x" | "y">> = [
  { kind: "sticker", emoji: "😂", label: "笑到模糊", size: 42 },
  { kind: "sticker", emoji: "🤔", label: "有点意思", size: 40 },
  { kind: "sticker", emoji: "🥹", label: "委屈巴巴", size: 40 },
  { kind: "sticker", emoji: "🔥", label: "燃起来", size: 44 },
  { kind: "sticker", emoji: "👍", label: "真不错", size: 42 },
  { kind: "sticker", emoji: "🤯", label: "脑洞大开", size: 42 }
];

const PROMPT_PRESETS = [
  "二次元猫猫喝奶茶，粉色系，Q萌",
  "大头狗子吐槽加班，漫画分镜",
  "赛博朋克风格的打工人自拍",
  "气泡字怒吼，搞怪贴纸风",
  "小孩举牌，暖色，手写字体"
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

function App() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const downloadButtonRef = useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = useState<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const {
    prompt,
    setPrompt,
    aiLoading,
    setAiLoading,
    setBackground,
    background,
    layers,
    addText,
    addSticker,
    updateLayer,
    updateLayerPosition,
    removeLayer,
    selectedId,
    selectLayer
  } = useMemeStore();

  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedId),
    [layers, selectedId]
  );

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Delete" && selectedId) {
        removeLayer(selectedId);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [removeLayer, selectedId]);

  const handleUpload = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result?.toString();
      if (result) {
        setBackground(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const generateAiImage = async () => {
    if (!prompt.trim()) return;
    try {
      setAiLoading(true);
      const response = await fetch(
        `${AI_ENDPOINT}/${encodeURIComponent(prompt)}?width=768&height=768&model=flux&seed=${Math.floor(Math.random() * 10000)}`
      );
      if (!response.ok) {
        throw new Error("AI 生成失败，请稍后再试");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setBackground(url);
    } catch (error) {
      console.error(error);
      alert("免费 AI 服务暂时不可用，请稍后再试一次～");
    } finally {
      setAiLoading(false);
    }
  };

  const startDrag = (
    id: string,
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    event.stopPropagation();
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const layer = layers.find((l) => l.id === id);
    if (!layer) return;
    const offsetX = event.clientX - rect.left - layer.x;
    const offsetY = event.clientY - rect.top - layer.y;
    setDragging({ id, offsetX, offsetY });
    selectLayer(id);
  };

  const stopDrag = () => setDragging(null);

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left - dragging.offsetX, 0, rect.width - 32);
    const y = clamp(event.clientY - rect.top - dragging.offsetY, 0, rect.height - 32);
    updateLayerPosition(dragging.id, x, y);
  };

  const downloadMeme = async () => {
    if (!canvasRef.current) return;
    if (downloadButtonRef.current) {
      downloadButtonRef.current.disabled = true;
    }
    try {
      const dataUrl = await toPng(canvasRef.current, { pixelRatio: 2 });
      const link = document.createElement("a");
      link.download = "meme.png";
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error(error);
      alert("导出失败，请重试");
    } finally {
      if (downloadButtonRef.current) {
        downloadButtonRef.current.disabled = false;
      }
    }
  };

  const handleSelectPrompt = (text: string) => setPrompt(text);

  const handleAddWatermark = () =>
    addText({
      text: "AI Meme Studio",
      fontSize: 14,
      fontWeight: 600,
      background: "#00000080",
      x: 18,
      y: (canvasRef.current?.clientHeight ?? 320) - 40
    });

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <p className="subtitle">表情包生成器 · 免费内置 AI</p>
          <h1>AI Meme Studio</h1>
        </div>
        <button className="ghost" onClick={() => addText()}>
          + 文案
        </button>
      </header>

      <section className="card">
        <div className="row gap">
          <div className="input-col">
            <label className="label">AI 描述</label>
            <div className="input-wrap">
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="例：捂嘴偷笑的猫猫，漫画风"
              />
              <button className="primary" onClick={generateAiImage} disabled={aiLoading}>
                {aiLoading ? "生成中..." : "AI 生成底图"}
              </button>
            </div>
            <div className="preset-row">
              {PROMPT_PRESETS.map((item) => (
                <button
                  key={item}
                  className="chip"
                  onClick={() => handleSelectPrompt(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <p className="muted">
              默认使用 Pollinations 免费模型，无需注册即可生成。若生成慢可稍等或重试。
            </p>
          </div>
          <div className="input-col upload">
            <label className="label">上传图片</label>
            <label className="upload-box">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleUpload(e.target.files?.[0])}
              />
              <div>
                <p>点击或拖拽上传本地图片</p>
                <span className="muted">PNG/JPG，移动端相册也可</span>
              </div>
            </label>
            <div className="preset-row">
              <button className="chip" onClick={() => setBackground(undefined)}>
                清空底图
              </button>
              <button className="chip" onClick={handleAddWatermark}>
                快速添加水印
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="editor-card">
        <div className="editor">
          <div className="editor-bg">
            <div
              ref={canvasRef}
              className={clsx("canvas", !layers.length && !canvasRef.current && "empty")}
              style={{
                backgroundImage: background ? `url(${background})` : undefined
              }}
              onPointerDown={() => selectLayer(null)}
              onPointerMove={handlePointerMove}
              onPointerUp={stopDrag}
              onPointerLeave={stopDrag}
            >
              {!background && (
                <div className="placeholder">
                  <p>等待上传或 AI 生成的底图</p>
                  <span className="muted">支持拖动元素，双击选中</span>
                </div>
              )}

              {layers.map((layer) =>
                layer.kind === "text" ? (
                  <div
                    key={layer.id}
                    className={clsx(
                      "layer text-layer",
                      selectedId === layer.id && "selected"
                    )}
                    style={{
                      top: layer.y,
                      left: layer.x,
                      color: layer.color,
                      fontSize: `${layer.fontSize}px`,
                      fontWeight: layer.fontWeight,
                      textAlign: layer.align,
                      background: layer.background
                    }}
                    onPointerDown={(e) => startDrag(layer.id, e)}
                    onDoubleClick={() => selectLayer(layer.id)}
                  >
                    {layer.text}
                  </div>
                ) : (
                  <div
                    key={layer.id}
                    className={clsx(
                      "layer sticker-layer",
                      selectedId === layer.id && "selected"
                    )}
                    style={{
                      top: layer.y,
                      left: layer.x,
                      fontSize: `${layer.size}px`
                    }}
                    onPointerDown={(e) => startDrag(layer.id, e)}
                    onDoubleClick={() => selectLayer(layer.id)}
                  >
                    <span role="img" aria-label={layer.label}>
                      {layer.emoji}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        <div className="toolbar">
          <button className="ghost" onClick={() => addText()}>
            新文字
          </button>
          <div className="separator" />
          <button className="ghost" onClick={() => addSticker(STICKER_PRESETS[0])}>
            贴纸
          </button>
          <div className="separator" />
          <button ref={downloadButtonRef} className="primary" onClick={downloadMeme}>
            导出 PNG
          </button>
        </div>
      </section>

      <section className="card">
        <div className="row gap">
          <div className="control-col">
            <h3>贴纸素材</h3>
            <div className="sticker-grid">
              {STICKER_PRESETS.map((item) => (
                <button
                  key={item.label}
                  className="sticker-btn"
                  onClick={() => addSticker(item)}
                  aria-label={item.label}
                >
                  <span className="emoji">{item.emoji}</span>
                  <span className="label">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="control-col">
            <h3>图层管理</h3>
            <div className="layer-list">
              {layers.map((layer) => (
                <div
                  key={layer.id}
                  className={clsx(
                    "layer-item",
                    selectedId === layer.id && "active"
                  )}
                  onClick={() => selectLayer(layer.id)}
                >
                  <div className="layer-meta">
                    <span className="badge">
                      {layer.kind === "text" ? "文案" : "贴纸"}
                    </span>
                    <span className="text">
                      {layer.kind === "text" ? (layer as TextLayer).text : (layer as StickerLayer).label}
                    </span>
                  </div>
                  <button
                    className="ghost danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeLayer(layer.id);
                    }}
                  >
                    删除
                  </button>
                </div>
              ))}
              {!layers.length && <p className="muted">暂无图层，添加文字或贴纸吧</p>}
            </div>
          </div>
        </div>
      </section>

      {selectedLayer && (
        <section className="card sticky-panel">
          <h3>已选中：{selectedLayer.kind === "text" ? "文字" : "贴纸"}</h3>
          {selectedLayer.kind === "text" ? (
            <div className="panel-grid">
              <label className="panel-field">
                <span>文本</span>
                <input
                  value={selectedLayer.text}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, { text: e.target.value })
                  }
                />
              </label>
              <label className="panel-field">
                <span>字体大小</span>
                <input
                  type="range"
                  min={14}
                  max={48}
                  value={selectedLayer.fontSize}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, {
                      fontSize: Number(e.target.value)
                    })
                  }
                />
              </label>
              <label className="panel-field">
                <span>粗细</span>
                <input
                  type="range"
                  min={400}
                  max={900}
                  step={50}
                  value={selectedLayer.fontWeight}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, {
                      fontWeight: Number(e.target.value)
                    })
                  }
                />
              </label>
              <label className="panel-field">
                <span>颜色</span>
                <input
                  type="color"
                  value={selectedLayer.color}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, { color: e.target.value })
                  }
                />
              </label>
              <label className="panel-field">
                <span>背景遮罩</span>
                <input
                  type="color"
                  value={(selectedLayer.background ?? "#000000").slice(0, 7)}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, {
                      background: `${e.target.value}80`
                    })
                  }
                />
              </label>
              <label className="panel-field">
                <span>对齐</span>
                <select
                  value={selectedLayer.align}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, {
                      align: e.target.value as TextLayer["align"]
                    })
                  }
                >
                  <option value="left">左</option>
                  <option value="center">中</option>
                  <option value="right">右</option>
                </select>
              </label>
            </div>
          ) : (
            <div className="panel-grid">
              <label className="panel-field">
                <span>尺寸</span>
                <input
                  type="range"
                  min={28}
                  max={96}
                  value={selectedLayer.size}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, {
                      size: Number(e.target.value)
                    })
                  }
                />
              </label>
              <label className="panel-field">
                <span>描述</span>
                <input
                  value={selectedLayer.label}
                  onChange={(e) =>
                    updateLayer(selectedLayer.id, { label: e.target.value })
                  }
                />
              </label>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default App;
