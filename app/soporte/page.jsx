import {redirect} from "next/navigation";
// Preserve old links without showing the retired guided-service checkout.
export default function Support(){redirect("/#preguntas");}
