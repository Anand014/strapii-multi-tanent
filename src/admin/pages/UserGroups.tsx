import * as React from "react";
import {
  Box,
  Button,
  Checkbox,
  Flex,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  Typography,
} from "@strapi/design-system";
import {
  Page,
  useAPIErrorHandler,
  useFetchClient,
  useNotification,
} from "@strapi/strapi/admin";
import { useQuery, useMutation, useQueryClient } from "react-query";
import { useIntl } from "react-intl";

type Group = { id: number; documentId: string; name: string };
type User = {
  id: number;
  firstname?: string;
  lastname?: string;
  email?: string;
  username?: string;
  groups: Group[];
};

const API_BASE = "/api/admin-user-groups";

export default function UserGroupsPage() {
  const { formatMessage } = useIntl();
  const { get, put } = useFetchClient();
  const { toggleNotification } = useNotification();
  const { formatAPIError } = useAPIErrorHandler();
  const queryClient = useQueryClient();

  const [selectedGroupsByUserId, setSelectedGroupsByUserId] = React.useState<
    Record<number, string[]>
  >({});

  const {
    data: users = [],
    isLoading: usersLoading,
    isError: usersError,
    error: usersErrorDetail,
  } = useQuery<User[]>(
    ["admin-user-groups", "users"],
    async () => {
      const { data } = await get(API_BASE + "/users");
      return data;
    },
    { retry: false },
  );

  const {
    data: groups = [],
    isLoading: groupsLoading,
    isError: groupsError,
  } = useQuery<Group[]>(
    ["admin-user-groups", "groups"],
    async () => {
      const { data } = await get(API_BASE + "/groups");
      return data;
    },
    { retry: false },
  );

  const saveMutation = useMutation(
    ({
      userId,
      groupDocumentIds,
    }: {
      userId: number;
      groupDocumentIds: string[];
    }) => put(`${API_BASE}/users/${userId}`, { groups: groupDocumentIds }),
    {
      onSuccess() {
        queryClient.invalidateQueries(["admin-user-groups", "users"]);
        toggleNotification({
          type: "success",
          message: formatMessage({
            id: "user-groups.save.success",
            defaultMessage: "Groups saved",
          }),
        });
      },
      onError(error) {
        toggleNotification({
          type: "danger",
          message: formatAPIError(error as any),
        });
      },
    },
  );

  const getUserSelectedDocumentIds = (user: User): string[] =>
    selectedGroupsByUserId[user.id] ??
    user.groups?.map((g) => g.documentId) ??
    [];

  const setUserSelectedDocumentIds = (
    userId: number,
    documentIds: string[],
  ) => {
    setSelectedGroupsByUserId((prev) => ({ ...prev, [userId]: documentIds }));
  };

  const toggleGroupForUser = (user: User, group: Group) => {
    const current = getUserSelectedDocumentIds(user);
    const next = current.includes(group.documentId)
      ? current.filter((id) => id !== group.documentId)
      : [...current, group.documentId];
    setUserSelectedDocumentIds(user.id, next);
  };

  const handleSave = (user: User) => {
    const documentIds = getUserSelectedDocumentIds(user);
    saveMutation.mutate({ userId: user.id, groupDocumentIds: documentIds });
  };

  const isLoading = usersLoading || groupsLoading;
  const hasError = usersError || groupsError;

  if (isLoading) {
    return <Page.Loading />;
  }

  if (hasError) {
    const message =
      usersErrorDetail &&
      typeof (usersErrorDetail as any)?.response?.data?.error?.message ===
        "string"
        ? (usersErrorDetail as any).response.data.error.message
        : formatMessage({
            id: "user-groups.error.load",
            defaultMessage:
              "Could not load users or groups. Make sure you are logged in as an admin.",
          });
    return (
      <Page.Main>
        <Page.Title>
          {formatMessage({
            id: "user-groups.page.title",
            defaultMessage: "User groups",
          })}
        </Page.Title>
        <Box padding={6}>
          <Typography textColor="danger600">{message}</Typography>
        </Box>
      </Page.Main>
    );
  }

  return (
    <Page.Main style={{ padding: "2rem" }}>
      <Page.Title>
        {formatMessage({
          id: "user-groups.page.title",
          defaultMessage: "User groups",
        })}
      </Page.Title>
      <Box paddingBottom={6}>
        <Typography variant="beta">
          {formatMessage({
            id: "user-groups.page.description",
            defaultMessage:
              "Assign groups to admin users. Users will only see content for their assigned groups.",
          })}
        </Typography>
        <Typography
          variant="pi"
          textColor="neutral600"
          style={{ marginTop: 8 }}
        >
          {formatMessage({
            id: "user-groups.page.howto",
            defaultMessage:
              "Check the groups for each user, then click Save on that row.",
          })}
        </Typography>
      </Box>
      <Table colCount={3} rowCount={users.length}>
        <Thead>
          <Tr>
            <Th>
              {formatMessage({
                id: "user-groups.user",
                defaultMessage: "User",
              })}
            </Th>
            <Th>
              {formatMessage({
                id: "user-groups.groups",
                defaultMessage: "Groups",
              })}
            </Th>
            <Th>
              <Typography />
            </Th>
          </Tr>
        </Thead>
        <Tbody>
          {users.map((user) => (
            <Tr key={user.id}>
              <Td>
                <Typography>
                  {[user.firstname, user.lastname].filter(Boolean).join(" ") ||
                    user.email ||
                    user.username ||
                    `User #${user.id}`}
                </Typography>
                {user.email && (
                  <Typography variant="pi" textColor="neutral500">
                    {user.email}
                  </Typography>
                )}
              </Td>
              <Td>
                <Flex gap={2} wrap="wrap">
                  {groups.map((group) => (
                    <Checkbox
                      key={group.documentId}
                      name={`user-${user.id}-group-${group.documentId}`}
                      checked={getUserSelectedDocumentIds(user).includes(
                        group.documentId,
                      )}
                      onCheckedChange={() => toggleGroupForUser(user, group)}
                    >
                      {group.name}
                    </Checkbox>
                  ))}
                  {groups.length === 0 && (
                    <Typography variant="pi" textColor="neutral500">
                      {formatMessage({
                        id: "user-groups.no-groups",
                        defaultMessage: "No groups",
                      })}
                    </Typography>
                  )}
                </Flex>
              </Td>
              <Td>
                <Button
                  variant="secondary"
                  size="S"
                  onClick={() => handleSave(user)}
                  disabled={saveMutation.isLoading}
                >
                  {formatMessage({
                    id: "user-groups.save",
                    defaultMessage: "Save",
                  })}
                </Button>
              </Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
      {users.length === 0 && (
        <Box padding={6}>
          <Typography textColor="neutral500">
            {formatMessage({
              id: "user-groups.no-users",
              defaultMessage: "No admin users",
            })}
          </Typography>
        </Box>
      )}
    </Page.Main>
  );
}
