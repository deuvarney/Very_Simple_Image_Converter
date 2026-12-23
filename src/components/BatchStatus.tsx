import { Alert, Button, Modal, Progress } from "antd";
import { isUnfinished, type Choice, type State } from "@/lib/conversionStore";
import styles from "./converter.module.css";

export default function BatchStatus({
  conversions,
  deferred,
  proposed,
  onCancel,
  onResolve,
  onDropDeferred,
}: Pick<State, "conversions" | "deferred" | "proposed"> & {
  onCancel: () => void;
  onResolve: (choice: Choice) => void;
  onDropDeferred: () => void;
}) {
  const batch = conversions.filter((item) => item.inBatch);
  const done = batch.filter((item) => item.status === "done").length;
  const running = batch.some(isUnfinished);

  return (
    <>
      {running && batch.length > 1 && (
        <div className={styles.batch}>
          <span>
            Converted {done} of {batch.length}
          </span>
          <Progress
            aria-label="Batch progress"
            percent={Math.round((done / batch.length) * 100)}
            showInfo={false}
          />
          <Button onClick={onCancel}>Cancel batch</Button>
        </div>
      )}

      {deferred && (
        <Alert
          className={styles.notice}
          type="info"
          title="Your new settings will apply when this batch finishes."
          action={<Button onClick={onDropDeferred}>Don’t apply</Button>}
        />
      )}

      <Modal
        open={proposed !== null}
        title="A batch is still converting"
        onCancel={() => onResolve("keep")}
        footer={null}
      >
        <p>When should the new settings apply?</p>
        <div className={styles.choices}>
          <Button type="primary" onClick={() => onResolve("after")}>
            After this batch, then redo all
          </Button>
          <Button onClick={() => onResolve("waiting")}>
            Only to images still waiting
          </Button>
          <Button danger onClick={() => onResolve("restart")}>
            Cancel the batch and restart now
          </Button>
          <Button type="text" onClick={() => onResolve("keep")}>
            Keep the current settings
          </Button>
        </div>
      </Modal>
    </>
  );
}
