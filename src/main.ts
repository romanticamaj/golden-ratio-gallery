import "@fontsource-variable/noto-serif-tc";
import "@fontsource-variable/noto-sans-tc";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/jetbrains-mono";
import "./gen/brush.css";
import "./styles/tokens.css";
import "./styles/base.css";
import { mount } from "svelte";
import App from "./App.svelte";

const app = mount(App, { target: document.getElementById("app")! });
export default app;
