import { useEffect, useMemo, useState } from "react";
import { Plus, Package, Wrench, ShoppingBag, AlertTriangle, CheckCircle } from "lucide-react";
import {
  getAllInventory,
  createInventory,
  sellInventory,
  getEquipmentLogs,
  createEquipmentLog,
  updateEquipmentLog,
} from "../../api/endpoints";
import {
  PageHeader,
  Button,
  Card,
  Badge,
  Modal,
  Field,
  Input,
  Select,
  Alert,
  Spinner,
  EmptyState,
} from "../../components/ui";

const INVENTORY_CATEGORIES = ["Supplements", "Apparel", "Beverages", "Equipment", "Accessories", "Other"];

export default function Operations() {
  const [activeTab, setActiveTab] = useState("inventory"); // "inventory" | "equipment"
  const [inventory, setInventory] = useState([]);
  const [equipmentLogs, setEquipmentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [addInvModal, setAddInvModal] = useState(false);
  const [sellModal, setSellModal] = useState(null); // Item to sell
  const [addEquipModal, setAddEquipModal] = useState(false);

  const loadData = () => {
    setLoading(true);
    Promise.all([
      getAllInventory().catch(() => []),
      getEquipmentLogs().catch(() => []),
    ])
      .then(([inv, eq]) => {
        setInventory(Array.isArray(inv) ? inv : []);
        setEquipmentLogs(Array.isArray(eq) ? eq : []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(loadData, []);

  const handleUpdateEquipStatus = async (id, status) => {
    try {
      await updateEquipmentLog(id, { status });
      loadData();
    } catch (err) {
      alert("Failed to update equipment status.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Facility & Operations"
        title="Inventory POS & Equipment Maintenance"
        action={
          activeTab === "inventory" ? (
            <Button onClick={() => setAddInvModal(true)}>
              <Plus size={16} /> Add Inventory Item
            </Button>
          ) : (
            <Button onClick={() => setAddEquipModal(true)}>
              <Plus size={16} /> Log Equipment Service
            </Button>
          )
        }
      />

      {/* Tabs */}
      <div className="mb-4 flex gap-2 border-b border-line pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("inventory")}
          className={`flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "inventory"
              ? "bg-primary-600 text-white"
              : "bg-paper text-ink-soft hover:text-ink"
          }`}
        >
          <ShoppingBag size={16} /> Retail Inventory POS ({inventory.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("equipment")}
          className={`flex items-center gap-2 rounded px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === "equipment"
              ? "bg-primary-600 text-white"
              : "bg-paper text-ink-soft hover:text-ink"
          }`}
        >
          <Wrench size={16} /> Equipment Servicing Logs ({equipmentLogs.length})
        </button>
      </div>

      {activeTab === "inventory" && (
        <Card>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
              <Spinner /> Loading inventory stock…
            </div>
          ) : inventory.length === 0 ? (
            <EmptyState
              title="No retail items added"
              body="Add protein powders, gym gear, or energy drinks to track retail sales."
              action={<Button onClick={() => setAddInvModal(true)}>Add Inventory Item</Button>}
            />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                  <th className="px-5 py-3 font-medium">Item Name</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Unit Price</th>
                  <th className="px-5 py-3 font-medium">Stock Status</th>
                  <th className="px-5 py-3 font-medium">Units Sold</th>
                  <th className="px-5 py-3 text-right font-medium">POS Quick Sale</th>
                </tr>
              </thead>
              <tbody>
                {inventory.map((item) => {
                  const isLowStock = item.stockQuantity <= 5;
                  return (
                    <tr key={item._id} className="border-b border-line last:border-0 hover:bg-black/[0.015]">
                      <td className="px-5 py-3 font-medium text-ink">{item.itemName}</td>
                      <td className="px-5 py-3">
                        <Badge tone="neutral">{item.category}</Badge>
                      </td>
                      <td className="px-5 py-3 font-semibold text-ink">₹{item.price}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`font-semibold ${isLowStock ? "text-red-600" : "text-ink"}`}>
                            {item.stockQuantity} in stock
                          </span>
                          {isLowStock && (
                            <Badge tone="danger">
                              <AlertTriangle size={12} className="inline mr-1" /> Low Stock
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-ink-soft">{item.soldCount || 0} units</td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          size="sm"
                          disabled={item.stockQuantity <= 0}
                          onClick={() => setSellModal(item)}
                        >
                          Sell Stock
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {activeTab === "equipment" && (
        <Card>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-soft">
              <Spinner /> Loading equipment logs…
            </div>
          ) : equipmentLogs.length === 0 ? (
            <EmptyState
              title="No equipment maintenance logs"
              body="Track treadmill servicing, cable machine repairs, and dumbbell maintenance."
              action={<Button onClick={() => setAddEquipModal(true)}>Log Equipment Service</Button>}
            />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-ink-faint">
                  <th className="px-5 py-3 font-medium">Equipment Name</th>
                  <th className="px-5 py-3 font-medium">Last Serviced</th>
                  <th className="px-5 py-3 font-medium">Next Servicing Due</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Maintenance Notes</th>
                  <th className="px-5 py-3 text-right font-medium">Update Status</th>
                </tr>
              </thead>
              <tbody>
                {equipmentLogs.map((eq) => {
                  const isOperational = eq.status === "operational";
                  return (
                    <tr key={eq._id} className="border-b border-line last:border-0 hover:bg-black/[0.015]">
                      <td className="px-5 py-3 font-medium text-ink">{eq.equipmentName}</td>
                      <td className="px-5 py-3 text-ink-soft">
                        {eq.lastServicedDate ? new Date(eq.lastServicedDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-5 py-3 text-ink-soft">
                        {eq.nextServicingDate ? new Date(eq.nextServicingDate).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={isOperational ? "success" : "danger"}>
                          {isOperational ? "Operational" : "Under Maintenance"}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-ink-soft max-w-xs truncate">{eq.notes || "—"}</td>
                      <td className="px-5 py-3 text-right space-x-2">
                        {isOperational ? (
                          <button
                            type="button"
                            onClick={() => handleUpdateEquipStatus(eq._id, "under_maintenance")}
                            className="text-xs font-medium text-red-600 hover:text-red-800"
                          >
                            Mark Under Repairs
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUpdateEquipStatus(eq._id, "operational")}
                            className="text-xs font-medium text-emerald-600 hover:text-emerald-800"
                          >
                            Mark Operational
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {/* Add Inventory Modal */}
      {addInvModal && (
        <AddInventoryModal
          onClose={() => setAddInvModal(false)}
          onSaved={() => {
            setAddInvModal(false);
            loadData();
          }}
        />
      )}

      {/* Sell Inventory Modal */}
      {sellModal && (
        <SellInventoryModal
          item={sellModal}
          onClose={() => setSellModal(null)}
          onSaved={() => {
            setSellModal(null);
            loadData();
          }}
        />
      )}

      {/* Add Equipment Modal */}
      {addEquipModal && (
        <AddEquipmentModal
          onClose={() => setAddEquipModal(false)}
          onSaved={() => {
            setAddEquipModal(false);
            loadData();
          }}
        />
      )}
    </div>
  );
}

function AddInventoryModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    itemName: "",
    category: "Supplements",
    price: "",
    stockQuantity: 10,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createInventory(form);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to add inventory item.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Add Retail Inventory Item" width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Item Name">
          <Input
            required
            placeholder="e.g. Whey Protein Isolate 1kg, Gym Shaker Bottle"
            value={form.itemName}
            onChange={(e) => setForm({ ...form, itemName: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Category">
            <Select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Retail Price (₹)">
            <Input
              type="number"
              required
              min="0"
              placeholder="0.00"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Stock Quantity">
          <Input
            type="number"
            required
            min="1"
            value={form.stockQuantity}
            onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Add Item
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function SellInventoryModal({ item, onClose, onSaved }) {
  const [qty, setQty] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await sellInventory(item._id, qty);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to complete POS sale.");
    } finally {
      setSaving(false);
    }
  };

  const totalPrice = (Number(qty) || 0) * (item.price || 0);

  return (
    <Modal open onClose={onClose} title={`Retail POS Sale — ${item.itemName}`} width="max-w-md">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <div className="rounded border border-line bg-paper p-3 text-sm">
          <p className="text-ink-soft">Available Stock: <span className="font-semibold text-ink">{item.stockQuantity} units</span></p>
          <p className="text-ink-soft">Unit Price: <span className="font-semibold text-ink">₹{item.price}</span></p>
        </div>
        <Field label="Quantity to Sell">
          <Input
            type="number"
            required
            min="1"
            max={item.stockQuantity}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </Field>
        <div className="flex items-center justify-between border-t border-line pt-3 font-semibold text-lg text-ink">
          <span>Total Payable:</span>
          <span className="text-primary-600">₹{totalPrice.toLocaleString()}</span>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving || qty > item.stockQuantity}>
            {saving && <Spinner />} Confirm POS Sale
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function AddEquipmentModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    equipmentName: "",
    lastServicedDate: new Date().toISOString().split("T")[0],
    nextServicingDate: "",
    status: "operational",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await createEquipmentLog(form);
      onSaved();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to log equipment maintenance.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Log Equipment Maintenance" width="max-w-lg">
      <form onSubmit={submit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Equipment Name / ID">
          <Input
            required
            placeholder="e.g. Commercial Treadmill #3, Smith Machine"
            value={form.equipmentName}
            onChange={(e) => setForm({ ...form, equipmentName: e.target.value })}
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Last Serviced Date">
            <Input
              type="date"
              required
              value={form.lastServicedDate}
              onChange={(e) => setForm({ ...form, lastServicedDate: e.target.value })}
            />
          </Field>
          <Field label="Next Scheduled Servicing">
            <Input
              type="date"
              value={form.nextServicingDate}
              onChange={(e) => setForm({ ...form, nextServicingDate: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Operational Status">
          <Select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            <option value="operational">Operational & Working</option>
            <option value="under_maintenance">Under Repairs / Maintenance</option>
          </Select>
        </Field>
        <Field label="Maintenance Notes">
          <Input
            placeholder="Replaced motor belt, cable wire tightened, oiled pulleys"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving && <Spinner />} Save Log
          </Button>
        </div>
      </form>
    </Modal>
  );
}
