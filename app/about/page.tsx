import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
};

export default function AboutPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">About</h1>
      <p className="mt-3 text-slate-600">
        A placeholder page, here so the navigation points somewhere real.
      </p>
    </>
  );
}
