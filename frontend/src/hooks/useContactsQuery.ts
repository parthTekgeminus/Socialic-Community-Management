import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContact,
  deleteContact,
  importContacts,
  listContacts,
  updateContact,
  type CreateContactInput,
  type ImportContactsInput,
  type ListContactsQuery,
  type UpdateContactInput,
} from "../services/contactsApi";

export const CONTACTS_QUERY_KEY = ["contacts"] as const;

export function useContactsQuery(
  params: Omit<ListContactsQuery, "signal" | "accessToken"> & {
    accessToken: string | null;
  },
) {
  return useQuery({
    queryKey: [
      ...CONTACTS_QUERY_KEY,
      params.accessToken ? "auth" : "anon",
      params.q ?? "",
      params.city ?? "",
      params.tag ?? "",
      params.linked ?? "all",
      params.page ?? 1,
      params.limit ?? 20,
    ],
    enabled: Boolean(params.accessToken),
    queryFn: ({ signal }) =>
      listContacts({
        ...params,
        accessToken: params.accessToken!,
        signal,
      }),
  });
}

export function useCreateContactMutation(accessToken: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateContactInput) => {
      if (!accessToken) throw new Error("Sign in to save contacts.");
      return createContact(accessToken, input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CONTACTS_QUERY_KEY });
    },
  });
}

export function useUpdateContactMutation(accessToken: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      contactId,
      input,
    }: {
      contactId: string;
      input: UpdateContactInput;
    }) => {
      if (!accessToken) throw new Error("Sign in to update contacts.");
      return updateContact(accessToken, contactId, input);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CONTACTS_QUERY_KEY });
    },
  });
}

export function useDeleteContactMutation(accessToken: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contactId: string) => {
      if (!accessToken) throw new Error("Sign in to delete contacts.");
      return deleteContact(accessToken, contactId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: CONTACTS_QUERY_KEY });
    },
  });
}

export function useImportContactsMutation(accessToken: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ImportContactsInput) => {
      if (!accessToken) throw new Error("Sign in to import contacts.");
      return importContacts(accessToken, input);
    },
    onSuccess: (result) => {
      if (!result.dryRun) {
        void qc.invalidateQueries({ queryKey: CONTACTS_QUERY_KEY });
      }
    },
  });
}
