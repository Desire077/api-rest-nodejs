export class ApiResponse {
  public success: boolean;
  public statusCode: number;
  public message: string;
  public data?: any;

  constructor(statusCode: number, data?: any, message: string = 'Success') {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    if (data) {
      this.data = data;
    }
  }
}