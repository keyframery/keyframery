import "./app.css"
import { render } from "@solidjs/web"
import { App } from "./App"

if (import.meta.env.DEV && /^#\/[^/]+\//.test(location.hash)) {
  void import("./bench")
} else {
  render(() => <App />, document.getElementById("app")!)
}
