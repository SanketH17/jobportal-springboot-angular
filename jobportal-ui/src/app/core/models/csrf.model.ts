export interface CsrfTokenResponse {
  token: string;
  parameterName: string;
  headerName: string;
}

export interface CsrfHeader {
  headerName: string;
  token: string;
}
