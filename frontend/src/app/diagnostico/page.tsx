import { notFound } from "next/navigation";
import DiagnosticoClient from "./DiagnosticoClient";

export default function DiagnosticoPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DiagnosticoClient />;
}
