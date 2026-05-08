"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";

import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import { LinkNode, TOGGLE_LINK_COMMAND, $isLinkNode } from "@lexical/link";
import {
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
  REMOVE_LIST_COMMAND,
  $isListNode,
} from "@lexical/list";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $isRangeSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_ELEMENT_COMMAND,
  FORMAT_TEXT_COMMAND,
  REDO_COMMAND,
  SELECTION_CHANGE_COMMAND,
  UNDO_COMMAND,
} from "lexical";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  HeadingNode,
  QuoteNode,
} from "@lexical/rich-text";
import { $patchStyleText, $setBlocksType } from "@lexical/selection";
import {
  Bold,
  ChevronDown,
  Code2,
  Highlighter,
  Italic,
  Link2,
  List,
  Minus,
  RotateCcw,
  RotateCw,
  Underline,
} from "lucide-react";

type RichTextEditorFieldProps = {
  name: string;
  label: string;
  defaultValue: string;
  placeholder?: string;
};

type ToolbarState = {
  isBold: boolean;
  isItalic: boolean;
  isUnderline: boolean;
  isCode: boolean;
  isLink: boolean;
  canUndo: boolean;
  canRedo: boolean;
  blockType: "paragraph" | "h2" | "h3" | "quote" | "list";
};

const INITIAL_STATE: ToolbarState = {
  isBold: false,
  isItalic: false,
  isUnderline: false,
  isCode: false,
  isLink: false,
  canUndo: false,
  canRedo: false,
  blockType: "paragraph",
};

const FONT_FAMILIES = ["Arial", "Tajawal", "Noto Sans Arabic", "Cairo"];

export default function RichTextEditorField({
  name,
  label,
  defaultValue,
  placeholder,
}: RichTextEditorFieldProps) {
  const [htmlValue, setHtmlValue] = useState(defaultValue);
  const normalizedInitial = useMemo(
    () => defaultValue || "<p></p>",
    [defaultValue],
  );

  const initialConfig = useMemo(
    () => ({
      namespace: "article-editor",
      theme: {
        paragraph: "mb-3",
      },
      nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode],
      onError(error: Error) {
        throw error;
      },
    }),
    [],
  );

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-semibold text-zinc-700">{label}</label>

      <LexicalComposer initialConfig={initialConfig}>
        <div className="overflow-hidden rounded-lg border border-zinc-300 bg-white">
          <ToolbarPlugin />

          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className="min-h-72 w-full px-4 py-3 text-sm leading-8 focus:outline-none"
                dir="rtl"
              />
            }
            placeholder={
              <div className="pointer-events-none px-4 py-3 text-sm text-zinc-400">
                {placeholder || "اكتب محتوى المقال هنا..."}
              </div>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />

          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin />
          <InitialHtmlPlugin initialHtml={normalizedInitial} />

          <OnChangePlugin
            onChange={(editorState, editor) => {
              editorState.read(() => {
                setHtmlValue($generateHtmlFromNodes(editor, null));
              });
            }}
          />
        </div>
      </LexicalComposer>

      <input type="hidden" name={name} value={htmlValue} />
    </div>
  );
}

function InitialHtmlPlugin({ initialHtml }: { initialHtml: string }) {
  const [editor] = useLexicalComposerContext();

  useEffect(() => {
    editor.update(() => {
      const parser = new DOMParser();
      const dom = parser.parseFromString(initialHtml, "text/html");
      const nodes = $generateNodesFromDOM(editor, dom);
      const root = $getRoot();
      root.clear();
      if (nodes.length) {
        root.append(...nodes);
      } else {
        root.append($createParagraphNode());
      }
    });
  }, [editor, initialHtml]);

  return null;
}

function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext();
  const [state, setState] = useState<ToolbarState>(INITIAL_STATE);
  const [fontFamily, setFontFamily] = useState("Arial");
  const [fontSize, setFontSize] = useState(15);
  const [textColor, setTextColor] = useState("#1f2937");
  const [highlightColor, setHighlightColor] = useState("#fef08a");
  const [alignment, setAlignment] = useState<
    "left" | "center" | "right" | "justify"
  >("left");
  const [textTransform, setTextTransform] = useState("none");
  const [insertOption, setInsertOption] = useState("insert");

  useEffect(() => {
    const updateToolbar = () => {
      editor.getEditorState().read(() => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection)) return;

        const anchorNode = selection.anchor.getNode();
        const topLevel = anchorNode.getTopLevelElementOrThrow();
        const parent = topLevel.getParent();
        const formatType = topLevel.getFormatType();

        let blockType: ToolbarState["blockType"] = "paragraph";
        if ($isHeadingNode(topLevel)) {
          blockType = topLevel.getTag() === "h3" ? "h3" : "h2";
        } else if (topLevel.getType() === "quote") {
          blockType = "quote";
        } else if ($isListNode(topLevel) || (!!parent && $isListNode(parent))) {
          blockType = "list";
        }

        const selectedNodes = selection.getNodes();
        const isLink = selectedNodes.some((node) => {
          const nodeParent = node.getParent();
          return $isLinkNode(node) || (!!nodeParent && $isLinkNode(nodeParent));
        });

        setState((prev) => ({
          ...prev,
          isBold: selection.hasFormat("bold"),
          isItalic: selection.hasFormat("italic"),
          isUnderline: selection.hasFormat("underline"),
          isCode: selection.hasFormat("code"),
          isLink,
          blockType,
        }));

        if (
          formatType === "left" ||
          formatType === "center" ||
          formatType === "right" ||
          formatType === "justify"
        ) {
          setAlignment(formatType);
        }
      });
    };

    const unregisterSelection = editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      () => {
        updateToolbar();
        return false;
      },
      COMMAND_PRIORITY_LOW,
    );

    const unregisterUndo = editor.registerCommand(
      CAN_UNDO_COMMAND,
      (payload) => {
        setState((prev) => ({ ...prev, canUndo: payload }));
        return false;
      },
      COMMAND_PRIORITY_LOW,
    );

    const unregisterRedo = editor.registerCommand(
      CAN_REDO_COMMAND,
      (payload) => {
        setState((prev) => ({ ...prev, canRedo: payload }));
        return false;
      },
      COMMAND_PRIORITY_LOW,
    );

    updateToolbar();

    return () => {
      unregisterSelection();
      unregisterUndo();
      unregisterRedo();
    };
  }, [editor]);

  const setBlockType = (value: ToolbarState["blockType"]) => {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;

      if (value === "paragraph") {
        $setBlocksType(selection, () => $createParagraphNode());
      } else if (value === "h2") {
        $setBlocksType(selection, () => $createHeadingNode("h2"));
      } else if (value === "h3") {
        $setBlocksType(selection, () => $createHeadingNode("h3"));
      } else if (value === "quote") {
        $setBlocksType(selection, () => $createQuoteNode());
      } else if (value === "list") {
        if (state.blockType === "list") {
          editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
        } else {
          editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
        }
      }
    });
  };

  const patchTextStyle = (styles: Record<string, string>) => {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      $patchStyleText(selection, styles);
    });
  };

  const applyFontSize = (size: number) => {
    const safeSize = Math.max(12, Math.min(40, size));
    setFontSize(safeSize);
    patchTextStyle({ "font-size": `${safeSize}px` });
  };

  const setLink = () => {
    const url = window.prompt("أدخل رابطاً كاملاً", "https://");
    if (url === null) return;
    const trimmed = url.trim();
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, trimmed || null);
  };

  return (
    <div className="sticky top-2 z-10 border-b border-zinc-200 bg-zinc-50/95 p-2 backdrop-blur-sm">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <IconButton
            title="تراجع"
            disabled={!state.canUndo}
            onClick={() => editor.dispatchCommand(UNDO_COMMAND, undefined)}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            title="إعادة"
            disabled={!state.canRedo}
            onClick={() => editor.dispatchCommand(REDO_COMMAND, undefined)}
          >
            <RotateCw className="h-3.5 w-3.5" />
          </IconButton>

          <ToolbarDivider />

          <SelectControl
            value={state.blockType}
            onChange={(value) =>
              setBlockType(value as ToolbarState["blockType"])
            }
            options={[
              { value: "paragraph", label: "Normal" },
              { value: "h2", label: "Heading 2" },
              { value: "h3", label: "Heading 3" },
              { value: "quote", label: "Quote" },
              { value: "list", label: "List" },
            ]}
          />

          <SelectControl
            value={fontFamily}
            onChange={(value) => {
              setFontFamily(value);
              patchTextStyle({ "font-family": value });
            }}
            options={FONT_FAMILIES.map((family) => ({
              value: family,
              label: family,
            }))}
            widthClass="w-32"
          />

          <div className="inline-flex items-center rounded-md border border-zinc-300 bg-white">
            <button
              type="button"
              className="px-2 py-1 text-zinc-600 hover:bg-zinc-100"
              onClick={() => applyFontSize(fontSize - 1)}
              aria-label="تصغير حجم الخط"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              value={fontSize}
              onChange={(event) =>
                applyFontSize(Number(event.target.value) || 15)
              }
              className="w-11 border-x border-zinc-300 bg-white px-1 py-1 text-center text-xs"
              aria-label="حجم الخط"
            />
            <button
              type="button"
              className="px-2 py-1 text-zinc-600 hover:bg-zinc-100"
              onClick={() => applyFontSize(fontSize + 1)}
              aria-label="تكبير حجم الخط"
            >
              +
            </button>
          </div>

          <ToolbarDivider />

          <IconButton
            title="عريض"
            active={state.isBold}
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "bold")}
          >
            <Bold className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            title="مائل"
            active={state.isItalic}
            onClick={() =>
              editor.dispatchCommand(FORMAT_TEXT_COMMAND, "italic")
            }
          >
            <Italic className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            title="تحته خط"
            active={state.isUnderline}
            onClick={() =>
              editor.dispatchCommand(FORMAT_TEXT_COMMAND, "underline")
            }
          >
            <Underline className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton
            title="كود"
            active={state.isCode}
            onClick={() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, "code")}
          >
            <Code2 className="h-3.5 w-3.5" />
          </IconButton>
          <IconButton title="رابط" active={state.isLink} onClick={setLink}>
            <Link2 className="h-3.5 w-3.5" />
          </IconButton>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-md border border-zinc-300 bg-white px-2 py-1">
            <span className="text-xs font-semibold text-zinc-600">A</span>
            <input
              type="color"
              value={textColor}
              onChange={(event) => {
                const value = event.target.value;
                setTextColor(value);
                patchTextStyle({ color: value });
              }}
              className="ml-1 h-4 w-5 cursor-pointer border-none bg-transparent p-0"
              aria-label="لون النص"
            />
          </div>

          <div className="inline-flex items-center rounded-md border border-zinc-300 bg-white px-2 py-1">
            <Highlighter className="h-3.5 w-3.5 text-zinc-600" />
            <input
              type="color"
              value={highlightColor}
              onChange={(event) => {
                const value = event.target.value;
                setHighlightColor(value);
                patchTextStyle({ "background-color": value });
              }}
              className="ml-1 h-4 w-5 cursor-pointer border-none bg-transparent p-0"
              aria-label="تمييز النص"
            />
          </div>

          <SelectControl
            value={textTransform}
            onChange={(value) => {
              setTextTransform(value);
              patchTextStyle({ "text-transform": value });
            }}
            options={[
              { value: "none", label: "Aa" },
              { value: "uppercase", label: "UPPER" },
              { value: "lowercase", label: "lower" },
              { value: "capitalize", label: "Capitalize" },
            ]}
            widthClass="w-24"
          />

          <ToolbarDivider />

          <SelectControl
            value={insertOption}
            onChange={(value) => {
              setInsertOption(value);
              if (value === "link") setLink();
              if (value === "list") setBlockType("list");
              if (value === "quote") setBlockType("quote");
              if (value !== "insert") {
                setInsertOption("insert");
              }
            }}
            options={[
              { value: "insert", label: "+ Insert" },
              { value: "link", label: "Insert Link" },
              { value: "list", label: "Insert List" },
              { value: "quote", label: "Insert Quote" },
            ]}
            widthClass="w-28"
          />

          <SelectControl
            value={alignment}
            onChange={(value) => {
              const align = value as "left" | "center" | "right" | "justify";
              setAlignment(align);
              editor.dispatchCommand(FORMAT_ELEMENT_COMMAND, align);
            }}
            options={[
              { value: "left", label: "Left Align" },
              { value: "center", label: "Center" },
              { value: "right", label: "Right Align" },
              { value: "justify", label: "Justify" },
            ]}
            widthClass="w-32"
          />
        </div>
      </div>
    </div>
  );
}

function IconButton({
  title,
  children,
  onClick,
  active = false,
  disabled = false,
}: {
  title: string;
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-45 ${
        active
          ? "border-blue-300 bg-blue-50 text-blue-700"
          : "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100"
      }`}
    >
      {children}
    </button>
  );
}

function SelectControl({
  value,
  onChange,
  options,
  widthClass = "w-28",
}: {
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  widthClass?: string;
}) {
  return (
    <div className={`relative inline-flex ${widthClass}`}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 w-full appearance-none rounded-md border border-zinc-300 bg-white px-2 pr-7 text-xs text-zinc-700"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
    </div>
  );
}

function ToolbarDivider() {
  return <span className="h-7 w-px bg-zinc-300" />;
}
