import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import AdminEditSheet from "../../components/admin/AdminEditSheet";
import { useOutletContext } from "react-router-dom";
import {
    createAdminUser,
    deactivateAdminUser,
    getAdminPermissions,
    getAdminUsers,
    updateAdminUser,
} from "../../services/adminService";
import { getApiErrorMessage } from "../../utils/apiErrors";
import { adminQueryKeys } from "../../utils/queryKeys";

const PAGE_SIZE = 20;

function AdminUsersPage() {
    const queryClient = useQueryClient();
    const { access, user } = useOutletContext();
    const [offset, setOffset] = useState(0);
    const [editingUser, setEditingUser] = useState(null);
    const params = { limit: PAGE_SIZE, offset };
    const canCreate = access.is_superuser || access.permissions.includes("auth.add_user");
    const canEdit = access.is_superuser || access.permissions.includes("auth.change_user");
    const canDelete = access.is_superuser || access.permissions.includes("auth.delete_user");
    const canManagePermissions = canCreate || canEdit;

    const usersQuery = useQuery({
        queryKey: adminQueryKeys.users(params),
        queryFn: ({ signal }) => getAdminUsers(params, signal),
    });
    const permissionsQuery = useQuery({
        queryKey: adminQueryKeys.permissions(),
        queryFn: ({ signal }) => getAdminPermissions(signal),
        enabled: canManagePermissions,
    });

    const saveMutation = useMutation({
        mutationFn: ({ id, values }) =>
            id
                ? updateAdminUser(id, values)
                : createAdminUser(values),
        onSuccess: async (_, variables) => {
            setEditingUser(null);
            if (!variables.id) setOffset(0);
            toast.success(
                variables.id
                    ? "Utilizador actualizado."
                    : "Utilizador criado.",
            );
            await queryClient.invalidateQueries({
                queryKey: adminQueryKeys.users(),
            });
        },
        onError: (error) => {
            toast.error(
                getApiErrorMessage(error, "Não foi possível guardar o utilizador."),
            );
        },
    });

    const deactivateMutation = useMutation({
        mutationFn: deactivateAdminUser,
        onSuccess: async () => {
            toast.success("Utilizador bloqueado.");
            await queryClient.invalidateQueries({
                queryKey: adminQueryKeys.users(),
            });
        },
        onError: (error) => {
            toast.error(
                getApiErrorMessage(error, "Não foi possível bloquear o utilizador."),
            );
        },
    });

    const users = usersQuery.data?.results ?? [];
    const count = usersQuery.data?.count ?? 0;
    const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
    const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
    const availablePermissions = (permissionsQuery.data ?? []).filter(
        ({ code }) => access.is_superuser || access.permissions.includes(code),
    );
    const permissionOptions = availablePermissions.map(({ code }) => ({
        value: code,
        label: code,
    }));

    function openCreateSheet() {
        setEditingUser({
            mode: "create",
            initialValues: { username: "", email: "", password: "", permissions: [] },
        });
    }

    function openEditSheet(target) {
        setEditingUser({
            mode: "edit",
            user: target,
            initialValues: {
                permissions: target.permissions.filter((permission) =>
                    availablePermissions.some(({ code }) => code === permission),
                ),
                ...(!target.is_active && {
                    is_active: String(target.is_active),
                }),
            },
        });
    }

    async function handleSave(values) {
        const payload =
            editingUser.mode === "create"
                ? {
                      ...values,
                      email: values.email || "",
                      permissions: values.permissions,
                  }
                : {
                      permissions: values.permissions,
                      ...(values.is_active !== undefined && {
                          is_active: values.is_active === "true",
                      }),
                  };
        await saveMutation.mutateAsync({
            id: editingUser.user?.id,
            values: payload,
        }).catch(() => {});
    }

    function handleDeactivate(target) {
        if (window.confirm(`Bloquear a conta de ${target.username}?`)) {
            deactivateMutation.mutate(target.id);
        }
    }

    const sheetFields =
        editingUser?.mode === "create"
            ? [
                  { name: "username", label: "Nome de utilizador" },
                  { name: "email", label: "E-mail", type: "email", required: false },
                  { name: "password", label: "Palavra-passe", type: "password" },
                  {
                      name: "permissions",
                      label: "Permissões",
                      type: "checkboxes",
                      options: permissionOptions,
                  },
              ]
            : [
                  {
                      name: "permissions",
                      label: "Permissões",
                      type: "checkboxes",
                      options: permissionOptions,
                  },
                  ...(!editingUser?.user?.is_active
                      ? [
                            {
                                name: "is_active",
                                label: "Estado",
                                type: "select",
                                options: [
                                    { value: "false", label: "Bloqueado" },
                                    { value: "true", label: "Activo" },
                                ],
                            },
                        ]
                      : []),
              ];

    if (usersQuery.isPending) {
        return <p className="admin-feedback">A carregar utilizadores…</p>;
    }

    if (usersQuery.isError) {
        return (
            <section className="admin-feedback" role="alert">
                <p>{getApiErrorMessage(usersQuery.error, "Não foi possível carregar os utilizadores.")}</p>
                <button
                    className="admin-button admin-button--secondary"
                    type="button"
                    onClick={() => usersQuery.refetch()}
                >
                    Tentar novamente
                </button>
            </section>
        );
    }

    return (
        <div className="admin-page">
            <section className="admin-page__intro">
                <div>
                    <p className="admin-eyebrow">GESTÃO</p>
                    <h2>Utilizadores</h2>
                    <p>Lista de contas da plataforma.</p>
                </div>
                <div className="admin-page__actions">
                    <span className="admin-count">{count} utilizadores</span>
                    {canCreate && (
                        <button
                            className="admin-button admin-button--primary"
                            type="button"
                            onClick={openCreateSheet}
                            disabled={permissionsQuery.isError}
                        >
                            <Plus size={17} aria-hidden="true" />
                            Adicionar
                        </button>
                    )}
                </div>
            </section>

            {permissionsQuery.isError && canManagePermissions && (
                <p className="admin-form-error" role="alert">
                    Não foi possível carregar as permissões disponíveis; edição e
                    criação estão temporariamente indisponíveis.
                </p>
            )}

            <div className="admin-card admin-table-wrap">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>Utilizador</th>
                            <th>E-mail</th>
                            <th>Staff</th>
                            <th>Superuser</th>
                            <th>Estado</th>
                            <th>Permissões</th>
                            <th aria-label="Acções" />
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((target) => {
                            const canManageTarget =
                                !target.is_superuser || access.is_superuser;
                            const canPreservePermissions =
                                access.is_superuser ||
                                target.permissions.every((permission) =>
                                    access.permissions.includes(permission),
                                );
                            const canEditTarget =
                                canEdit &&
                                canManageTarget &&
                                canPreservePermissions &&
                                !permissionsQuery.isError;
                            const canDeactivateTarget =
                                canDelete &&
                                canManageTarget &&
                                target.is_active &&
                                target.username !== user?.username;

                            return (
                                <tr key={target.id}>
                                    <td className="admin-table__primary">
                                        {target.username}
                                    </td>
                                    <td>{target.email || "—"}</td>
                                    <td>{target.is_staff ? "Sim" : "Não"}</td>
                                    <td>{target.is_superuser ? "Sim" : "Não"}</td>
                                    <td>
                                        <span
                                            className={`admin-status${target.is_active ? " is-active" : " is-muted"}`}
                                        >
                                            {target.is_active ? "Activo" : "Bloqueado"}
                                        </span>
                                    </td>
                                    <td>{target.permissions.length}</td>
                                    <td>
                                        {(canEditTarget || canDeactivateTarget) && (
                                            <div className="admin-table__actions">
                                                {canEditTarget && (
                                                    <button
                                                        className="admin-icon-button"
                                                        type="button"
                                                        aria-label={`Editar ${target.username}`}
                                                        title="Editar permissões/estado"
                                                        onClick={() =>
                                                            openEditSheet(target)
                                                        }
                                                    >
                                                        <Pencil
                                                            size={16}
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                )}
                                                {canDeactivateTarget && (
                                                    <button
                                                        className="admin-icon-button admin-icon-button--danger"
                                                        type="button"
                                                        aria-label={`Bloquear ${target.username}`}
                                                        title="Bloquear"
                                                        onClick={() =>
                                                            handleDeactivate(target)
                                                        }
                                                        disabled={deactivateMutation.isPending}
                                                    >
                                                        <Trash2
                                                            size={16}
                                                            aria-hidden="true"
                                                        />
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                        {users.length === 0 && (
                            <tr>
                                <td colSpan="7" className="admin-table__empty">
                                    Não existem utilizadores nesta página.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <nav className="admin-pagination" aria-label="Paginação de utilizadores">
                <button
                    className="admin-button admin-button--secondary"
                    type="button"
                    onClick={() => setOffset((current) => Math.max(0, current - PAGE_SIZE))}
                    disabled={offset === 0}
                >
                    Anterior
                </button>
                <span>Página {currentPage} de {totalPages}</span>
                <button
                    className="admin-button admin-button--secondary"
                    type="button"
                    onClick={() => setOffset((current) => current + PAGE_SIZE)}
                    disabled={currentPage >= totalPages}
                >
                    Seguinte
                </button>
            </nav>

            {editingUser && !permissionsQuery.isPending && (
                <AdminEditSheet
                    key={`${editingUser.mode}-${editingUser.user?.id ?? "new"}`}
                    title={
                        editingUser.mode === "create"
                            ? "Criar utilizador"
                            : "Editar utilizador"
                    }
                    description={
                        editingUser.mode === "create"
                            ? "Cria uma conta administrativa e escolhe as permissões."
                            : "Actualiza as permissões ou o estado desta conta."
                    }
                    initialValues={editingUser.initialValues}
                    fields={sheetFields}
                    onClose={() => setEditingUser(null)}
                    onSave={handleSave}
                />
            )}
        </div>
    );
}

export default AdminUsersPage;
