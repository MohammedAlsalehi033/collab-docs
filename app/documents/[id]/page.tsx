import type { JSONContent } from "@tiptap/core";
import { notFound } from "next/navigation";
import { findDocument } from "../../../lib/access";
import { listAttachments, MAX_MB } from "../../../lib/attachments";
import { listPeople } from "../../../lib/documents";
import { requireUser } from "../../../lib/session";
import { AttachmentsDialog } from "./attachments-dialog";
import { DocumentEditor } from "./editor";
import { ShareDialog } from "./share-dialog";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const document = await findDocument((await params).id, user.id);
  if (!document) notFound();
  return (
    <DocumentEditor
      id={document.id}
      title={document.title}
      content={document.content as JSONContent}
      version={document.version}
    >
      <AttachmentsDialog
        id={document.id}
        attachments={await listAttachments(document.id, user.id)}
        canChange={document.role !== "viewer"}
        maxMb={MAX_MB}
      />
      {document.role === "owner" && (
        <ShareDialog id={document.id} people={await listPeople(document.id, user.id)} />
      )}
    </DocumentEditor>
  );
}
