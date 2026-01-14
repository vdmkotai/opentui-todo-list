import {
  createCliRenderer,
  TextAttributes,
  type KeyEvent,
} from "@opentui/core";
import { createRoot, useKeyboard, useRenderer } from "@opentui/react";
import { useState, useCallback } from "react";

interface Todo {
  id: number;
  text: string;
  completed: boolean;
}

// Keyboard action handlers
const createKeyHandlers = (
  todos: Todo[],
  selectedIndex: number,
  setSelectedIndex: React.Dispatch<React.SetStateAction<number>>,
  setMode: React.Dispatch<React.SetStateAction<"list" | "input">>,
  toggleTodo: (id: number) => void,
  deleteTodo: (id: number) => void,
  exitApp: () => void
) => ({
  navigateUp: () => {
    setSelectedIndex((prev) => Math.max(0, prev - 1));
  },

  navigateDown: () => {
    setSelectedIndex((prev) => Math.min(todos.length - 1, prev + 1));
  },

  toggleSelected: () => {
    const todo = todos[selectedIndex];
    if (todo) toggleTodo(todo.id);
  },

  deleteSelected: () => {
    const todo = todos[selectedIndex];
    if (todo) deleteTodo(todo.id);
  },

  switchMode: () => {
    setMode((prev) => (prev === "list" ? "input" : "list"));
  },

  exitApp,
});

// Check if key matches (supports both English and layout-independent keys)
const isKey = (key: KeyEvent, name: string): boolean => key.name === name;
const isCtrlKey = (key: KeyEvent, name: string): boolean =>
  key.ctrl && key.name === name;

function App() {
  const renderer = useRenderer();
  const [todos, setTodos] = useState<Todo[]>([
    { id: 1, text: "Learn OpenTUI", completed: false },
    { id: 2, text: "Build awesome terminal apps", completed: false },
    { id: 3, text: "Enjoy coding!", completed: true },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mode, setMode] = useState<"list" | "input">("list");

  const addTodo = useCallback((text: string) => {
    if (text.trim()) {
      setTodos((prev) => [
        ...prev,
        { id: Date.now(), text: text.trim(), completed: false },
      ]);
      setInputValue("");
    }
  }, []);

  const toggleTodo = useCallback((id: number) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  }, []);

  const deleteTodo = useCallback(
    (id: number) => {
      setTodos((prev) => {
        const newTodos = prev.filter((todo) => todo.id !== id);
        if (selectedIndex >= newTodos.length && newTodos.length > 0) {
          setSelectedIndex(newTodos.length - 1);
        }
        return newTodos;
      });
    },
    [selectedIndex]
  );

  const handleInputSubmit = useCallback(
    (value: string) => {
      addTodo(value);
      setMode("list");
    },
    [addTodo]
  );

  // Properly exit by stopping renderer first
  const exitApp = useCallback(() => {
    renderer?.stop();
    process.exit(0);
  }, [renderer]);

  const handlers = createKeyHandlers(
    todos,
    selectedIndex,
    setSelectedIndex,
    setMode,
    toggleTodo,
    deleteTodo,
    exitApp
  );

  // Key bindings map: key.name -> handler
  const listKeyBindings: Record<string, () => void> = {
    up: handlers.navigateUp,
    down: handlers.navigateDown,
    return: handlers.toggleSelected,
    space: handlers.toggleSelected,
    delete: handlers.deleteSelected,
    backspace: handlers.deleteSelected,
  };

  const globalKeyBindings: Record<string, () => void> = {
    tab: handlers.switchMode,
  };

  // Global keyboard handler
  // Note: Ctrl+C is handled by OpenTUI via exitOnCtrlC option
  useKeyboard((key) => {
    // Global bindings (work in any mode)
    const globalAction = globalKeyBindings[key.name];
    if (globalAction) {
      globalAction();
      return;
    }

    // List mode bindings
    if (mode === "list") {
      const listAction = listKeyBindings[key.name];
      if (listAction) listAction();
    }
  });

  const completedCount = todos.filter((t) => t.completed).length;

  return (
    <box flexDirection="column" padding={1} gap={1} flexGrow={1}>
      {/* Header */}
      <box flexDirection="column" alignItems="center" gap={1}>
        <ascii-font font="tiny" text="TODO List" color="#00aaff" />
        <text fg="#888888">
          {completedCount}/{todos.length} completed
        </text>
      </box>

      {/* Divider */}
      <text fg="#444444">{"─".repeat(50)}</text>

      {/* Todo list */}
      <box flexDirection="column" gap={0} flexGrow={1}>
        {todos.length === 0 ? (
          <text fg="#666666" attributes={TextAttributes.ITALIC}>
            No tasks yet. Press Tab to add one!
          </text>
        ) : (
          todos.map((todo, index) => {
            const isSelected = index === selectedIndex && mode === "list";
            const checkbox = todo.completed ? "[✓]" : "[ ]";
            const textStyle = todo.completed
              ? TextAttributes.DIM | TextAttributes.STRIKETHROUGH
              : TextAttributes.NONE;

            return (
              <box key={todo.id} flexDirection="row" gap={1}>
                <text
                  fg={isSelected ? "#00ff88" : "#444444"}
                  attributes={
                    isSelected ? TextAttributes.BOLD : TextAttributes.NONE
                  }
                >
                  {isSelected ? "▸" : " "}
                </text>
                <text
                  fg={todo.completed ? "#00ff88" : "#ffaa00"}
                  attributes={TextAttributes.BOLD}
                >
                  {checkbox}
                </text>
                <text
                  attributes={textStyle}
                  fg={todo.completed ? "#888888" : "#ffffff"}
                >
                  {todo.text}
                </text>
                {isSelected && (
                  <text fg="#ff5555" attributes={TextAttributes.DIM}>
                    {" "}
                    (Del to remove)
                  </text>
                )}
              </box>
            );
          })
        )}
      </box>

      {/* Divider */}
      <text fg="#444444">{"─".repeat(50)}</text>

      {/* Input at the bottom */}
      <box flexDirection="row" gap={1} alignItems="center">
        <text
          fg={mode === "input" ? "#00ff88" : "#666666"}
          attributes={TextAttributes.BOLD}
        >
          {mode === "input" ? "▸ +" : "  +"}
        </text>
        <input
          placeholder="Type new task, Enter to add..."
          value={inputValue}
          focused={mode === "input"}
          onInput={setInputValue}
          onSubmit={handleInputSubmit}
          onKeyDown={(key) => {
            if (key.name === "escape") {
              setInputValue("");
              setMode("list");
            }
          }}
          flexGrow={1}
          textColor="#ffffff"
          placeholderColor="#666666"
          focusedBackgroundColor="#1a1a2e"
        />
      </box>

      {/* Footer */}
      <text fg="#444444">{"─".repeat(50)}</text>
      <box flexDirection="row" gap={2} justifyContent="space-between">
        <box flexDirection="row" gap={2}>
          <text fg="#666666">
            <span fg="#00aaff" attributes={TextAttributes.BOLD}>
              Tab
            </span>{" "}
            switch
          </text>
          <text fg="#666666">
            <span fg="#888888" attributes={TextAttributes.BOLD}>
              ↑↓
            </span>{" "}
            nav
          </text>
          <text fg="#666666">
            <span fg="#888888" attributes={TextAttributes.BOLD}>
              Enter
            </span>{" "}
            {mode === "input" ? "add" : "toggle"}
          </text>
          <text fg="#666666">
            <span fg="#888888" attributes={TextAttributes.BOLD}>
              Del
            </span>{" "}
            remove
          </text>
          <text fg="#666666">
            <span fg="#888888" attributes={TextAttributes.BOLD}>
              Ctrl+C
            </span>{" "}
            quit
          </text>
        </box>
        <text
          fg={mode === "input" ? "#00ff88" : "#888888"}
          attributes={TextAttributes.BOLD}
        >
          [{mode === "input" ? "INPUT" : "LIST"}]
        </text>
      </box>
    </box>
  );
}

const renderer = await createCliRenderer({
  exitOnCtrlC: true, // Let OpenTUI handle Ctrl+C properly
  useAlternateScreen: true, // Use alternate buffer, preserves terminal history
});
createRoot(renderer).render(<App />);
