import {createTextElement as text} from "../../foundations/dom.js";
import {createMaskedIcon,opaqueMaskURL} from "../../components/icons.js";
import {FAULT_TYPE_META} from "./fault-data.js";

export function createFaultCodeBadge(event){
 const type=event.type||(event.tone==="orange"?"warning":"fault");
 const meta=FAULT_TYPE_META[type]||FAULT_TYPE_META.fault;
 const badge=text("span",`fault-warning-code-badge is-${meta.tone}`);
 badge.append(createMaskedIcon(opaqueMaskURL("asset-64.svg"),"fault-warning-code-icon"));
 badge.append(text("span","fault-warning-code",event.code,"Caption1/Medium"));
 return badge;
}
