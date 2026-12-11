// The first-run Desk's sample: a short, made-up support call that fits almost any app (an account setting that doesn't
// stick, search that misses, a missing export), so a new company can watch PMA split one conversation into pieces and
// file them as issues on its own Desk. Its "who" says it's a sample, so nobody mistakes it for a real customer.
import type { FeedbackSample } from "@/components/sources/DropZone";

export const SAMPLE_FEEDBACK: FeedbackSample = {
  who: "Sample customer",
  where: "Support call (sample)",
  text: [
    "Support: Thanks for calling. What's going on?",
    "Customer: Two things. I changed my email address in settings last week. It said saved, but every notification still goes to my old address.",
    "Support: Did you confirm the new address from the email we sent?",
    "Customer: I never got one. I checked spam too.",
    "Support: Sorry about that. And the second thing?",
    "Customer: Search. If I type a teammate's name in lowercase, nothing comes up. With a capital letter it works. It took me ages to work out.",
    "Customer: Oh, and it'd really help if I could export my history to a spreadsheet. I copy it out by hand every month for my manager.",
  ].join("\n"),
};
