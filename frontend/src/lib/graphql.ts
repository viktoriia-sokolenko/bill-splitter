const GRAPHQL_URL = process.env.NEXT_PUBLIC_GRAPHQL_URL ?? "http://localhost:8000/graphql";

export type User = { id: string; username: string };
export type Bill = { id: string; total?: number | null; status: string; createdAt?: string | null; receiptUrl?: string; items: Item[]; groupMembers: User[]; group: { id: string; name: string } };
export type Group = { id: string; name: string; leader: User; members: User[]; bills?: Bill[] };
export type Item = { id: string; name: string; price: number; quantity: number; status: string; claimedBy: User | null };

async function graphql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: query.trim(), variables }),
  });
  if (!res.ok) throw new Error(`GraphQL error: ${res.status}`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) {
    console.error("GraphQL errors:", json.errors);
    throw new Error(json.errors.map(e => e.message).join(", "));
  }
  if (!json.data) throw new Error("GraphQL response contained no data");
  return json.data as T;
}

export async function fetchGroups(userId: string): Promise<Group[]> {
  const data = await graphql<{ groups: Group[] }>(
    `
    query Groups($userId: ID!) {
      groups(userId: $userId) {
        id
        name
        leader { id username }
        members { id username }
      }
    }
  `, { userId });
  return data.groups;
}

export async function fetchGroup(groupId: string): Promise<Group> {
  const data = await graphql<{ group: Group }>(
    `
      query Group($groupId: ID!) {
        group(groupId: $groupId) {
          id
          name
          leader { id username }
          members { id username }
          bills {id total status createdAt}
        }
      }
    `,
    { groupId }
  );
  return data.group;
}

export async function createUser(username: string): Promise<User> {
  const data = await graphql<{ createUser: User }>(
    `
      mutation CreateUser($username: String!) {
        createUser(username: $username) {
          id
          username
        }
      }
    `,
    { username }
  );
  return data.createUser;
}

export async function addMemberToGroup(groupId: string, userId: string): Promise<Group> {
  const data = await graphql<{ addMemberToGroup: Group }>(
    `
      mutation AddMemberToGroup($groupId: ID!, $userId: ID!) {
        addMemberToGroup(groupId: $groupId, userId: $userId) {
          id
          name
          leader { id username }
          members { id username }
        }
      }
    `,
    { groupId, userId }
  );
  return data.addMemberToGroup;
}

export async function createGroup(name: string, leaderId: string, memberIds: string[]): Promise<Group> {
  const data = await graphql<{ createGroup: Group }>(
    `
      mutation CreateGroup($input: CreateGroupInput!) {
        createGroup(input: $input) {
          id
          name
          leader {
            id
            username
          }
          members {
            id
            username
          }
        }
      }
    `,
    { input: { name, leaderId, memberIds } }
  );
  return data.createGroup;
}

export async function fetchBill(billId: string): Promise<Bill> {
  const data = await graphql<{ bill: Bill }>(
    `
      query GetBill($billId: ID!) {
        bill(id: $billId) {
          id
          status
          total
          receiptUrl
          createdAt
          group {
            id
            name
          }
          items {
            id
            name
            price
            quantity
            status
            claimedBy {
              id
              username
            }
          }
          groupMembers {
            id
            username
          }
        }
      }
    `,
    { billId }
  );
  return data.bill;
}

export async function claimItem(itemId: string, userId: string): Promise<Item> {
  const data = await graphql<{ claimItem: Item }>(
    `
      mutation ClaimItem($itemId: ID!, $userId: ID!) {
        claimItem(itemId: $itemId, userId: $userId) {
          id
          name
          price
          quantity
          status
          claimedBy {
            id
            username
          }
        }
      }
    `,
    { itemId, userId }
  );
  return data.claimItem;
}

export async function searchItems(billId: string, query: string): Promise<Item[]> {
  const data = await graphql<{ searchItems: Item[] }>(
    `
      query SearchItems($billId: ID!, $query: String!) {
        searchItems(billId: $billId, query: $query) {
          id
          name
          price
          quantity
          status
          claimedBy { id username }
        }
      }
    `,
    { billId, query }
  );
  return data.searchItems;
}

export async function editGroup(groupId: string, name: string, memberIds: string[]): Promise<Group> {
  const data = await graphql<{ editGroup: Group }>(
    `
      mutation EditGroup($groupId: ID!, $input: EditGroupInput!) {
        editGroup(groupId: $groupId, input: $input) {
          id
          name
          leader { id username }
          members { id username }
        }
      }
    `,
    { groupId, input: { name, memberIds } }
  );
  return data.editGroup;
}
