# RFC: User and Group Management

**Author:** Viktoriia Sokolenko
**Date:** 2026-03-06 - 2026-03-07

## User stories

1. When I access the app for the first time, I can input the username by which all my actions (creating a group, claiming item) are identified.

2. As a group leader, I can create a group (with a name and group members list).

3. As a group leader, I can edit a group name and its members.

4. As a group member/leader, I can add more members to a group.

5. As a group member, I can see all bills associated with a group.

## User and Group Management

### Users

Users are identified by unique usernames (on database side, however, users also have automatically generated ids).

Authentication is currently out of scope for this project, so inputting username is considered enough to be identified as that user.

A new user is automatically created when:

- A username is entered during login and does not already exist.

- A username is added to a group that does not already exist in the system.

To simplify client logic, `createUser` mutation is called for all submitted usernames regardless of whether they already exist, and the backend handles checking whether a user with such username exists before attempting to create a new record. This approach helps to prevent multiple requests to check user record existence entered in different parts of the application (e.g., login form, group creation form, group edit form, or invite members form). The client then can use a single mutation to either fetch an existing user or create a new one if necessary.

The application uses a `UserProvider` from UserContext and `UserInitializer` client component to restore, create, and store the current user. `UserInitializer` is rendered at the top level of the application layout and wraps all pages inside the `UserProvider` so that a valid user is always available before the rest of the application renders.

On initial application load (whether it's the main page or a bill page):

1. The component checks localStorage for stored user data.

2. If user data exists, it is parsed and loaded into UserContext.

3. If no user is found, the user is prompted to enter a username.

4. When a username is submitted, the client calls a createUser mutation that either creates a new user or returns the existing user with that username.

The username is stored in UserContext (for runtime application state) and localStorage (for persistence across page reloads). The username is displayed in the header on all pages.

When the user clicks Log Out, the username is removed from UserContext and localStorage. After logout, the user must enter a username again before accessing the application.

### Groups

Groups allow users to:

- organize shared expenses/bills

- easily access bills without needing direct links

The main page of the application shows only the groups that the current user is a member of (`Query groups(userId: ID!): [Group!]!`).

#### Group creation
When creating a group, the user submits a form containing a group name and a list of member usernames. Any usernames entered that do not exist will automatically create new users. This ensures that all group members exist in the system. The group leader is automatically set as the user creating the group and automatically added to the group members list.

#### Group membership
Group membership is implemented using a GroupMember join entity that represents the many-to-many relationship between a User and a Group. Each GroupMember record represents one user belonging to one group. The Group entity cascades persistence operations to its GroupMember entities so that when a group is created, updated, or deleted, the corresponding GroupMember records are automatically created, updated, or removed. Because `orphanRemoval` is enabled, removing a member from the group.members collection automatically deletes the corresponding GroupMember record from the database.

#### Group management
While every group member can see the button to invite users, only the group leader can see the button to edit the group. Additionally, the group leader cannot be modified after group creation. These constraints ensure consistent group ownership and avoid ambiguity in group management responsibilities. 

#### Group editing
Group leader can edit group's name and its list of members. To prevent stale data issues, the group editing page fetches the latest group data using the groupId from the route parameters instead of relying on group data passed as component props. For simplicity of backend logic, the editGroup mutation does not track which members to add, remove, or keep. Instead, the client sends the complete updated list of member IDs. The backend then clears the existing membership records and recreates them using the provided list. For the purposes of bill splitting, this approach is acceptable because groups would most likely have few members, and, thus, the cost of clearing and re-adding membership records can be considered negligible. 

### Duplicate group members prevention

- Most importantly, on database side, group_members table has unique constraint on (group_id, user_id). 
- When a mutation for adding group member is run, backend checks in-memory if such group member already exists.
- When a user enters a duplicate username in a group members field in group creation form, it is automatically removed from the field.
- When a user tries to invite a user, frontend checks whether such username already exists as part of groupMembers of Group state and if it is a duplicate, an error is shown.

## Data Model

User
- id
- username

Group
- id
- name
- leader_id

GroupMember
- id
- group_id
- user_id


## API Design
```graphql
mutation CreateUser($username: String!) {
    createUser(username: $username) {
        id
        username
    }
}
query Groups($userId: ID!) {
    groups(userId: $userId) {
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
query Group($groupId: ID!) {
    group(groupId: $groupId) {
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
        bills {id total status createdAt}
    }
}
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
mutation EditGroup($groupId: ID!, $input: EditGroupInput!) {
    editGroup(groupId: $groupId, input: $input) {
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

mutation AddMemberToGroup($groupId: ID!, $userId: ID!) {
    addMemberToGroup(groupId: $groupId, userId: $userId) {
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
mutation RemoveMemberFromGroup($groupId: ID!, $userId: ID!){
  removeMemberFromGroup(groupId: $groupId, userId: $userId) {
    id
	members {
      id
      username
    }
  }
}
```