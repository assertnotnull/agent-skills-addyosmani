import { onSettled } from "solid-js";
import { APP_TITLE } from "./config";
import { AddHabitForm } from "./components/AddHabitForm";
import { HabitList } from "./components/HabitList";
import { StorageNotice } from "./components/StorageNotice";
import { getHabitStore } from "./stores/habit-store";
import "./App.css";

function App() {
  const store = getHabitStore();

  onSettled(() => {
    store.loadFromDisk();
  });

  return (
    <div class="app">
      <header class="app__header">
        <h1>{APP_TITLE}</h1>
        <p class="app__lede">On this device only. Data stays in your browser.</p>
      </header>
      <StorageNotice />
      <main class="app__main">
        <HabitList />
        <AddHabitForm />
      </main>
    </div>
  );
}

export default App;