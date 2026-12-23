import type { JSONContent } from "@tiptap/core";
import { notFound } from "next/navigation";
import { findDocument, listPeople } from "../../../lib/documents";
import { requireUser } from "../../../lib/session";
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
      canEdit={document.role !== "viewer"}
    >
      {document.role === "owner" && (
        <ShareDialog id={document.id} people={await listPeople(document.id, user.id)} />
      )}
    </DocumentEditor>
  );
}
