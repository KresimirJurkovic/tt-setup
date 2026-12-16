import type { Adapter } from "../types.ts";
import { andro } from "./andro.ts";
import { butterfly } from "./butterfly.ts";
import { donic } from "./donic.ts";
import { gewo } from "./gewo.ts";
import { joola } from "./joola.ts";
import { nittaku } from "./nittaku.ts";
import { stiga } from "./stiga.ts";
import { tibhar } from "./tibhar.ts";
import { victas } from "./victas.ts";
import { xiom } from "./xiom.ts";
import { yasaka } from "./yasaka.ts";

/** One adapter per brand, in the canonical brand order. */
export const ADAPTERS: Adapter[] = [butterfly, joola, nittaku, victas, tibhar, yasaka, donic, stiga, andro, gewo, xiom];
