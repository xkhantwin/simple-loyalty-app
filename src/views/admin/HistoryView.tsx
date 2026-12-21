import { History } from "lucide-react";
import { fmt } from "../../utils/format";
import { useMembers } from "../../controllers/useMembers";
import { useHistory } from "../../controllers/useHistory";
import { ReceiptDetails } from "../shared/ReceiptDetails";

export function HistoryView() {
  const { members, error } = useMembers();
  const history = useHistory();
  return (
    <>
      <h1>
        <History /> History
      </h1>
      {history.error}
      {!history.list ? (
        <section>
          {error}
          {members.map((member) => (
            <button
              key={member.member}
              onClick={() => history.choose(member.member)}
            >
              {member.name} · {member.member.slice(-6)}
            </button>
          ))}
        </section>
      ) : (
        <div className={"grid " + (history.receipt ? "detail" : "")}>
          <div>
            {!history.list.length && "No purchases yet"}
            {history.list.map((receipt, i) => (
              <button key={receipt.id} onClick={() => history.open(receipt)}>
                Receipt {i + 1} · {fmt(receipt.bill)} MMK
              </button>
            ))}
            <button onClick={history.back}>Back to customers</button>
          </div>
          {history.receipt && (
            <div>
              <ReceiptDetails receipt={history.receipt} />
              <button onClick={() => history.open(undefined)}>
                Back to receipts
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
