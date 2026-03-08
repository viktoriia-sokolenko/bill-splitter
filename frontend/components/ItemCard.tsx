import { Item } from "@/src/lib/graphql";

type ItemCardProps = {
  item: Item;
  onClaim: (id: string) => void;
  claimDisabled?: boolean;
};

export default function ItemCard({ item, onClaim, claimDisabled }: ItemCardProps) {
  const renderAction = () => {
    switch (item.status) {
      case "available":
        return (
          <button
            type="button"
            onClick={() => !claimDisabled && onClaim(item.id)}
            disabled={claimDisabled}
            className="rounded-lg bg-gradient-to-r from-[#00d9ff] to-[#00ff88] px-3 py-1 text-sm font-semibold text-black hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Claim
          </button>
        );

      case "locked":
        return <span className="text-sm text-yellow-300">Locking...</span>;

      case "claimed_full":
        return (
          <span className="text-sm text-white/60">
            Claimed{item.claimedBy ? ` by ${item.claimedBy.username}` : ""}
          </span>
        );

      default:
        return <span className="text-sm text-white/50">{item.status}</span>;
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-5 py-4 flex justify-between items-center">
      <div className="flex flex-col">
        <span className="font-medium">{item.name}</span>
        <span className="text-xs text-white/60">Qty: {item.quantity}</span>
      </div>

      <div className="flex items-center gap-4">
        <span className="w-16 text-right">${item.price.toFixed(2)}</span>

        <div className="w-20 flex justify-end">
          {renderAction()}
        </div>
      </div>
    </div>
  );
}