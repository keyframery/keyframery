/// <reference types="vite/client" />

import { mount } from "svelte"
import Bench from "./bench.svelte"
import "./bench.css"

mount(Bench, { target: document.getElementById("app")! })
