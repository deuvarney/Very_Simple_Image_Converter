import { useTranslations } from "use-intl";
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
  const t = useTranslations("batch");
  const batch = conversions.filter((item) => item.inBatch);
  const done = batch.filter((item) => item.status === "done").length;
  const running = batch.some(isUnfinished);

  return (
    <>
      {running && batch.length > 1 && (
        <div className={styles.batch}>
          <span>{t("progress", { done, total: batch.length })}</span>
          <Progress
            aria-label={t("progressLabel")}
            percent={Math.round((done / batch.length) * 100)}
            showInfo={false}
          />
          <Button onClick={onCancel}>{t("cancel")}</Button>
        </div>
      )}

      {deferred && (
        <Alert
          className={styles.notice}
          type="info"
          title={t("deferred")}
          action={<Button onClick={onDropDeferred}>{t("dontApply")}</Button>}
        />
      )}

      <Modal
        open={proposed !== null}
        title={t("dialogTitle")}
        onCancel={() => onResolve("keep")}
        footer={null}
      >
        <p>{t("question")}</p>
        <div className={styles.choices}>
          <Button type="primary" onClick={() => onResolve("after")}>
            {t("after")}
          </Button>
          <Button onClick={() => onResolve("waiting")}>
            {t("waiting")}
          </Button>
          <Button danger onClick={() => onResolve("restart")}>
            {t("restart")}
          </Button>
          <Button type="text" onClick={() => onResolve("keep")}>
            {t("keep")}
          </Button>
        </div>
      </Modal>
    </>
  );
}
