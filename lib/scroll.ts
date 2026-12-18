/** Smooth-scroll to a section id ("best-sellers" or "#best-sellers"). */
export const scrollToId = (id: string) =>
  document.getElementById(id.replace("#", ""))?.scrollIntoView({ behavior: "smooth", block: "start" });
