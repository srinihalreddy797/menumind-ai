// Lets Node's built-in test runner import app modules: maps the "@/..." path
// alias (tsconfig "paths") and adds the .ts/.tsx extensions Node requires.
import { register } from "node:module";

register("./resolve-alias.mjs", import.meta.url);
